import * as pty from 'node-pty'
import { getServerSupabaseClient, getServiceRoleSupabaseClient } from '../lib/supabase-server'
import { getAuthenticatedSupabaseClient } from '../lib/supabase-auth-server'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { TerminalSession } from '../types/terminal'
import { checkTerminalAccess } from '../lib/terminal-authorization'

interface PtySession {
  pty: pty.IPty
  channel: RealtimeChannel
  buffer: string[]
}

const activeSessions = new Map<string, PtySession>()

// Track if we've run the startup cleanup
let startupCleanupDone = false

export class TerminalManager {
  /**
   * Mark all active sessions as closed on server startup.
   * This handles the case where the server restarted but sessions
   * are still marked as "active" in the database.
   */
  static async cleanupStaleSessionsOnStartup(): Promise<void> {
    if (startupCleanupDone) {
      console.log('[TerminalManager] Startup cleanup already done, skipping')
      return
    }
    startupCleanupDone = true

    try {
      console.log('[TerminalManager] Running startup cleanup for stale sessions')
      const supabase = getServiceRoleSupabaseClient()

      // First check how many active sessions exist
      const { data: staleSessions, error: countError } = await supabase
        .from('terminal_sessions')
        .select('id, status')
        .eq('status', 'active')

      console.log('[TerminalManager] Found active sessions:', staleSessions?.length || 0)
      if (staleSessions && staleSessions.length > 0) {
        console.log('[TerminalManager] Active session IDs:', staleSessions.map(s => s.id))
      }

      if (countError) {
        console.error('[TerminalManager] Error checking active sessions:', countError)
        return
      }

      // Update them to error status (without metadata for now to avoid JSON issues)
      const { data, error } = await supabase
        .from('terminal_sessions')
        .update({
          status: 'error',
          updated_at: new Date().toISOString(),
        })
        .eq('status', 'active')
        .select('id')

      if (error) {
        console.error('[TerminalManager] Failed to cleanup stale sessions:', error)
        console.error('[TerminalManager] Error details:', JSON.stringify(error))
      } else {
        console.log(`[TerminalManager] Successfully cleaned up ${data.length} stale sessions`)
        if (data.length > 0) {
          console.log('[TerminalManager] Cleaned session IDs:', data.map(s => s.id))
        }
      }
    } catch (err) {
      console.error('[TerminalManager] Exception during startup cleanup:', err)
      // Don't throw - we don't want cleanup failures to block new session creation
    }
  }

  static async createSession(options: {
    shell?: string
    cols?: number
    rows?: number
    creatorId?: string
    accessToken?: string
  }): Promise<TerminalSession> {
    // Run startup cleanup on first session creation (don't await to avoid blocking)
    this.cleanupStaleSessionsOnStartup().catch(err => {
      console.error('[TerminalManager] Startup cleanup failed:', err)
    })

    console.log('[TerminalManager] Creating session with options:', options)

    // Use authenticated client if accessToken provided, otherwise use server client
    const supabase = options.accessToken
      ? getAuthenticatedSupabaseClient(options.accessToken)
      : getServerSupabaseClient()

    // Try using just shell name without full path for better compatibility
    const shell = options.shell || 'bash'
    const cols = options.cols || 80
    const rows = options.rows || 24

    console.log('[TerminalManager] Using shell:', shell)

    // Create database record
    const { data: session, error } = await supabase
      .from('terminal_sessions')
      .insert({
        shell,
        cols,
        rows,
        status: 'active',
        creator_id: options.creatorId || null,
      })
      .select()
      .single()

    if (error) {
      console.error('[TerminalManager] Database error:', error)
      throw new Error(`Failed to create session in database: ${error.message}`)
    }

    if (!session) {
      console.error('[TerminalManager] No session returned from database')
      throw new Error('Failed to create session: No data returned from database')
    }

    if (!session.id) {
      console.error('[TerminalManager] Session missing id:', session)
      throw new Error('Failed to create session: Session ID is missing')
    }

    console.log('[TerminalManager] Session created in database:', session.id)

    // Create Supabase Channel
    console.log('[TerminalManager] Creating channel for session:', session.id)
    const channel = supabase.channel(`terminal:${session.id}`)

    // Subscribe to input messages from clients
    try {
      await channel
        .on('broadcast', { event: 'input' }, async (payload) => {
          const ptySession = activeSessions.get(session.id)
          if (!ptySession || !payload.payload.data) return

          const { userId, accessToken } = payload.payload
          if (!userId || !accessToken) {
            console.warn(
              '[TerminalManager] Input rejected: Missing authentication'
            )
            return
          }

          try {
            // Allow owners and users with write permission to send input
            const access = await checkTerminalAccess(session.id, userId, accessToken)
            if (access !== 'owner' && access !== 'write') {
              console.warn('[TerminalManager] Input rejected: insufficient permissions')
              return
            }
            ptySession.pty.write(payload.payload.data)
          } catch (err) {
            console.warn(
              '[TerminalManager] Input rejected:',
              err instanceof Error ? err.message : 'Unauthorized'
            )
          }
        })
        .on('broadcast', { event: 'resize' }, async (payload) => {
          const ptySession = activeSessions.get(session.id)
          if (!ptySession) return

          const { userId, accessToken, cols: newCols, rows: newRows } = payload.payload
          if (!userId || !accessToken || !newCols || !newRows) return

          try {
            // Only session owners can resize
            const resizeAccess = await checkTerminalAccess(session.id, userId, accessToken)
            if (resizeAccess !== 'owner') {
              console.warn('[TerminalManager] Resize rejected: not owner')
              return
            }
            ptySession.pty.resize(newCols, newRows)

            // Update database
            await supabase
              .from('terminal_sessions')
              .update({
                cols: newCols,
                rows: newRows,
                updated_at: new Date().toISOString(),
              })
              .eq('id', session.id)
          } catch (err) {
            console.warn(
              '[TerminalManager] Resize rejected:',
              err instanceof Error ? err.message : 'Unauthorized'
            )
          }
        })
        .subscribe()

      console.log('[TerminalManager] Channel subscribed successfully')
    } catch (err) {
      console.error('[TerminalManager] Failed to create/subscribe channel:', err)
      throw new Error(`Failed to setup Supabase channel: ${err}`)
    }

    // Spawn PTY
    console.log('[TerminalManager] Spawning PTY with shell:', shell)
    let ptyProcess
    try {
      // Use simpler spawn configuration for compatibility
      const spawnOptions: any = {
        name: 'xterm-256color',
        cols,
        rows,
        cwd: process.env.HOME || process.cwd(),
      }

      // Only pass essential env vars to avoid issues
      if (process.env.HOME) {
        spawnOptions.env = {
          ...process.env,
          TERM: 'xterm-256color',
        }
      }

      ptyProcess = pty.spawn(shell, [], spawnOptions)
      console.log('[TerminalManager] PTY spawned successfully')
    } catch (err) {
      console.error('[TerminalManager] Failed to spawn PTY:', err)
      throw new Error(`Failed to spawn terminal: ${err}`)
    }

    const ptySession: PtySession = {
      pty: ptyProcess,
      channel,
      buffer: [],
    }

    // Listen to PTY output and broadcast to channel
    ptyProcess.onData((data) => {
      ptySession.buffer.push(data)

      // Keep buffer size reasonable
      if (ptySession.buffer.length > 1000) {
        ptySession.buffer.shift()
      }

      // Broadcast to all clients via channel
      channel.send({
        type: 'broadcast',
        event: 'output',
        payload: { data },
      })
    })

    // Handle PTY exit
    ptyProcess.onExit(async ({ exitCode }) => {
      await supabase
        .from('terminal_sessions')
        .update({ status: 'closed', updated_at: new Date().toISOString() })
        .eq('id', session.id)

      // Broadcast close event
      await channel.send({
        type: 'broadcast',
        event: 'close',
        payload: { exitCode },
      })

      // Cleanup
      await channel.unsubscribe()
      activeSessions.delete(session.id)
    })

    activeSessions.set(session.id, ptySession)

    return session
  }

  static async resizeSession(
    sessionId: string,
    cols: number,
    rows: number
  ): Promise<{ success: boolean }> {
    const session = activeSessions.get(sessionId)

    if (!session) {
      throw new Error(`Session ${sessionId} not found or inactive`)
    }

    session.pty.resize(cols, rows)

    const supabase = getServerSupabaseClient()
    await supabase
      .from('terminal_sessions')
      .update({ cols, rows, updated_at: new Date().toISOString() })
      .eq('id', sessionId)

    // Broadcast resize event
    await session.channel.send({
      type: 'broadcast',
      event: 'resize',
      payload: { cols, rows },
    })

    return { success: true }
  }

  static async closeSession(sessionId: string): Promise<{ success: boolean }> {
    console.log('[TerminalManager] Closing session:', sessionId)
    const session = activeSessions.get(sessionId)

    // Clean up active PTY session if it exists
    if (session) {
      console.log('[TerminalManager] Killing active PTY session')
      session.pty.kill()
      await session.channel.unsubscribe()
      activeSessions.delete(sessionId)
    } else {
      console.log('[TerminalManager] Session not in memory, updating database only')
    }

    // Always update database status, even if session isn't in memory
    // (e.g., after server restart)
    // Use service role client to bypass RLS since we've already checked ownership
    const supabase = getServiceRoleSupabaseClient()
    const { data, error } = await supabase
      .from('terminal_sessions')
      .update({ status: 'closed', updated_at: new Date().toISOString() })
      .eq('id', sessionId)
      .select()

    if (error) {
      console.error('[TerminalManager] Failed to update session status:', error)
      throw new Error(`Failed to close session: ${error.message}`)
    }

    if (data.length === 0) {
      console.warn('[TerminalManager] Update succeeded but no rows affected. Session may not exist:', sessionId)
    } else {
      console.log('[TerminalManager] Database updated successfully. Updated session:', JSON.stringify(data[0]))
    }

    return { success: true }
  }

  static getSessionBuffer(sessionId: string): string[] {
    const session = activeSessions.get(sessionId)
    return session ? session.buffer : []
  }

  static isSessionRunning(sessionId: string): boolean {
    return activeSessions.has(sessionId)
  }
}

// Graceful shutdown handler
process.on('SIGTERM', async () => {
  const supabase = getServerSupabaseClient()
  await supabase
    .from('terminal_sessions')
    .update({ status: 'error', updated_at: new Date().toISOString() })
    .eq('status', 'active')

  process.exit(0)
})
