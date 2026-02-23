import { getAuthenticatedSupabaseClient } from './supabase-auth-server'

export type TerminalAccessLevel = 'owner' | 'read' | 'none'

/**
 * Checks what level of access a user has to a terminal session.
 * Returns 'owner' if the user created the session,
 * 'read' if they have been granted read permission,
 * or 'none' if they have no access.
 */
export async function checkTerminalAccess(
  sessionId: string,
  userId: string,
  accessToken: string
): Promise<TerminalAccessLevel> {
  try {
    const supabase = getAuthenticatedSupabaseClient(accessToken)

    // Check if user is the session owner
    const { data: session } = await supabase
      .from('terminal_sessions')
      .select('creator_id')
      .eq('id', sessionId)
      .single()

    if (!session) {
      return 'none'
    }

    if (session.creator_id === userId) {
      return 'owner'
    }

    // Check if user has been granted permission
    const { data: permission } = await supabase
      .from('terminal_permissions')
      .select('permission_type')
      .eq('session_id', sessionId)
      .eq('user_id', userId)
      .single()

    if (permission && permission.permission_type === 'read') {
      return 'read'
    }

    return 'none'
  } catch (error) {
    console.error('[Authorization] Error checking access:', error)
    return 'none'
  }
}

/**
 * Requires that a user has at least read access to a session.
 * Throws an error if they have no access.
 * Returns the access level if successful.
 */
export async function requireSessionAccess(
  sessionId: string,
  userId: string,
  accessToken: string
): Promise<TerminalAccessLevel> {
  const access = await checkTerminalAccess(sessionId, userId, accessToken)
  if (access === 'none') {
    throw new Error('You do not have access to this terminal session')
  }
  return access
}

/**
 * Requires that a user is the owner of a session.
 * Throws an error if they are not the owner.
 */
export async function requireSessionOwnership(
  sessionId: string,
  userId: string,
  accessToken: string
): Promise<void> {
  const access = await checkTerminalAccess(sessionId, userId, accessToken)
  if (access !== 'owner') {
    throw new Error('Only the session owner can perform this action')
  }
}
