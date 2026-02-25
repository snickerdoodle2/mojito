import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  createTerminalSession,
  getTerminalBuffer,
} from '../server/terminal-sessions'
import type { TerminalSession } from '../types/terminal'
import type { RealtimeChannel } from '@supabase/supabase-js'

interface UseTerminalSessionOptions {
  sessionId?: string
  autoCreate?: boolean
  onOutput?: (data: string) => void
  onClose?: (exitCode?: number) => void
  userId: string
  accessToken: string
  readOnly?: boolean
}

export function useTerminalSession(options: UseTerminalSessionOptions) {
  const [session, setSession] = useState<TerminalSession | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)

  // Use refs for callbacks to avoid recreating subscriptions
  const onOutputRef = useRef(options.onOutput)
  const onCloseRef = useRef(options.onClose)

  useEffect(() => {
    onOutputRef.current = options.onOutput
    onCloseRef.current = options.onClose
  })

  // Create or connect to session
  useEffect(() => {
    const initSession = async () => {
      setIsLoading(true)
      setError(null)

      try {
        let currentSession: TerminalSession

        if (options.sessionId) {
          // Connect to existing session
          currentSession = { id: options.sessionId } as TerminalSession

          // Fetch and replay recent buffer
          const buffer = await getTerminalBuffer({
            data: {
              sessionId: options.sessionId,
              userId: options.userId,
              accessToken: options.accessToken,
            },
          })

          if (onOutputRef.current && buffer.length > 0) {
            buffer.forEach((data) => {
              onOutputRef.current!(data)
            })
          }
        } else if (options.autoCreate) {
          // Create new session
          currentSession = await createTerminalSession({
            data: {
              cols: 80,
              rows: 24,
              userId: options.userId,
              accessToken: options.accessToken,
            },
          })
        } else {
          setIsLoading(false)
          return
        }

        setSession(currentSession)
      } catch (err) {
        setError(err as Error)
        console.error('Failed to initialize session:', err)
      } finally {
        setIsLoading(false)
      }
    }

    initSession()
  }, [options.sessionId, options.autoCreate])

  // Subscribe to realtime channel
  useEffect(() => {
    if (!session?.id) return

    console.log(`terminal:${session.id}`)
    const channel = supabase.channel(`terminal:${session.id}`)

    channel
      .on('broadcast', { event: 'output' }, (payload) => {
        if (onOutputRef.current && payload.payload.data) {
          onOutputRef.current(payload.payload.data)
        }
      })
      .on('broadcast', { event: 'close' }, (payload) => {
        if (onCloseRef.current) {
          onCloseRef.current(payload.payload.exitCode)
        }
      })
      .subscribe((status) => {
        console.log('[useTerminalSession] Channel status:', status)
        if (status === 'SUBSCRIBED') {
          setIsConnected(true)
        } else if (status === 'CLOSED') {
          setIsConnected(false)
        }
      })

    channelRef.current = channel

    return () => {
      console.log('[useTerminalSession] Unsubscribing channel')
      channel.unsubscribe()
      channelRef.current = null
      setIsConnected(false)
    }
  }, [session?.id])

  // Methods
  const sendInput = async (input: string) => {
    if (options.readOnly) {
      console.warn('[useTerminalSession] Input blocked: read-only mode')
      console.log('[useTerminalSession] readOnly =', options.readOnly)
      return
    }

    if (!channelRef.current) {
      console.error('[useTerminalSession] No active channel')
      throw new Error('No active channel')
    }

    // Send without await to prevent blocking
    channelRef.current
      .send({
        type: 'broadcast',
        event: 'input',
        payload: {
          data: input,
          userId: options.userId,
          accessToken: options.accessToken,
        },
      })
      .catch((err) => {
        console.error('[useTerminalSession] Failed to send input:', err)
      })
  }

  const resize = async (cols: number, rows: number) => {
    if (options.readOnly) {
      console.warn('[useTerminalSession] Resize ignored: read-only mode')
      return
    }

    if (!session?.id) {
      throw new Error('No active session')
    }

    // Broadcast resize to channel so server can handle it
    if (channelRef.current) {
      await channelRef.current.send({
        type: 'broadcast',
        event: 'resize',
        payload: {
          cols,
          rows,
          userId: options.userId,
          accessToken: options.accessToken,
        },
      })
    }
  }

  return {
    session,
    isConnected,
    isLoading,
    error,
    sendInput,
    resize,
  }
}
