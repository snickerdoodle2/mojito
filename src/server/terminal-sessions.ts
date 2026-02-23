import { createServerFn } from '@tanstack/react-start'
import { TerminalManager } from './terminal-manager'
import { getServerSupabaseClient } from '../lib/supabase-server'

export const createTerminalSession = createServerFn({
  method: 'POST',
}).handler(async (options?: { shell?: string; cols?: number; rows?: number; creatorId?: string }) => {
  // Security check: require creatorId (user must be authenticated)
  if (!options?.creatorId) {
    throw new Error('Authentication required to create terminal sessions')
  }

  return await TerminalManager.createSession(options)
})

export const resizeTerminal = createServerFn({
  method: 'POST',
}).handler(
  async (options: { sessionId: string; cols: number; rows: number }) => {
    return await TerminalManager.resizeSession(
      options.sessionId,
      options.cols,
      options.rows
    )
  }
)

export const closeTerminalSession = createServerFn({
  method: 'POST',
}).handler(async (options: { sessionId: string }) => {
  return await TerminalManager.closeSession(options.sessionId)
})

export const getTerminalBuffer = createServerFn({
  method: 'GET',
}).handler(async (options: { sessionId: string }) => {
  return TerminalManager.getSessionBuffer(options.sessionId)
})

export const getTerminalSession = createServerFn({
  method: 'GET',
}).handler(async (options: { sessionId: string }) => {
  const supabase = getServerSupabaseClient()

  const { data: session, error } = await supabase
    .from('terminal_sessions')
    .select('*')
    .eq('id', options.sessionId)
    .single()

  if (error) {
    throw new Error(`Failed to fetch session: ${error.message}`)
  }

  return session
})
