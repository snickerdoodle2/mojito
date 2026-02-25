import { createServerFn } from '@tanstack/react-start'
import { TerminalManager } from './terminal-manager'
import {
  getServiceRoleSupabaseClient,
} from '../lib/supabase-server'
import {
  requireSessionAccess,
  requireSessionOwnership,
} from '../lib/terminal-authorization'
import {
  validateAccessToken,
  getAuthenticatedSupabaseClient,
} from '../lib/supabase-auth-server'
import type { TerminalPermission, TerminalSession } from '../types/terminal'

// Debug function to test parameter passing
export const testServerParams = createServerFn({
  method: 'POST',
})
  .inputValidator((data: unknown) => data as { userId: string; accessToken: string })
  .handler(async ({ data }) => {
    console.log('[testServerParams] Received data:', {
      hasData: !!data,
      userId: data.userId,
      hasAccessToken: !!data.accessToken,
    })

    return {
      received: {
        userId: data.userId,
        hasAccessToken: !!data.accessToken,
      },
    }
  })

export const createTerminalSession = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: unknown) =>
      data as {
        shell?: string
        cols?: number
        rows?: number
        userId: string
        accessToken: string
      }
  )
  .handler(async ({ data }): Promise<TerminalSession> => {
    console.log('[createTerminalSession] Received:', {
      hasData: !!data,
      hasUserId: !!data.userId,
      hasAccessToken: !!data.accessToken,
    })

    // Validate access token matches userId
    if (!data.userId || !data.accessToken) {
      console.error('[createTerminalSession] Missing auth:', {
        hasUserId: !!data.userId,
        hasAccessToken: !!data.accessToken,
      })
      throw new Error('Authentication required to create terminal sessions')
    }

    const validatedUserId = await validateAccessToken(data.accessToken)
    if (validatedUserId !== data.userId) {
      throw new Error('Invalid authentication credentials')
    }

    return await TerminalManager.createSession({
      shell: data.shell,
      cols: data.cols,
      rows: data.rows,
      creatorId: data.userId,
      accessToken: data.accessToken,
    })
  })

export const resizeTerminal = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: unknown) =>
      data as {
        sessionId: string
        cols: number
        rows: number
        userId: string
        accessToken: string
      }
  )
  .handler(async ({ data }) => {
    // Only owners can resize terminals
    await requireSessionOwnership(
      data.sessionId,
      data.userId,
      data.accessToken
    )

    return await TerminalManager.resizeSession(
      data.sessionId,
      data.cols,
      data.rows
    )
  })

export const closeTerminalSession = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: unknown) =>
      data as { sessionId: string; userId: string; accessToken: string }
  )
  .handler(async ({ data }) => {
    // Only owners can close terminals
    await requireSessionOwnership(
      data.sessionId,
      data.userId,
      data.accessToken
    )

    return await TerminalManager.closeSession(data.sessionId)
  })

export const getTerminalBuffer = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: unknown) =>
      data as { sessionId: string; userId: string; accessToken: string }
  )
  .handler(async ({ data }) => {
    // Require at least read access
    await requireSessionAccess(data.sessionId, data.userId, data.accessToken)

    return TerminalManager.getSessionScrollback(data.sessionId)
  })

export const getTerminalSession = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: unknown) =>
      data as { sessionId: string; userId: string; accessToken: string }
  )
  .handler(async ({ data }) => {
    console.log('[getTerminalSession] Received data:', {
      sessionId: data.sessionId,
      userId: data.userId,
      hasAccessToken: !!data.accessToken,
    })

    // Check access level and require at least read access
    const accessLevel = await requireSessionAccess(
      data.sessionId,
      data.userId,
      data.accessToken
    )

    const supabase = getAuthenticatedSupabaseClient(data.accessToken)

    const { data: session, error } = await supabase
      .from('terminal_sessions')
      .select('*')
      .eq('id', data.sessionId)
      .single()

    if (error) {
      throw new Error(`Failed to fetch session: ${error.message}`)
    }

    // Check if session is marked as active but not actually running
    // This can happen after server restart
    if (session.status === 'active') {
      const isRunning = TerminalManager.isSessionRunning(data.sessionId)
      if (!isRunning) {
        console.warn('[getTerminalSession] Session marked active but not running, marking as error')

        // Mark as error in database
        const serviceSupabase = getServiceRoleSupabaseClient()
        await serviceSupabase
          .from('terminal_sessions')
          .update({
            status: 'error',
            updated_at: new Date().toISOString(),
          })
          .eq('id', data.sessionId)

        // Update local session object
        session.status = 'error'
      }
    }

    return { ...session, accessLevel }
  })

/**
 * Invite a user to a terminal session (read-only access)
 * Supports inviting by username or email
 */
export const inviteUserToTerminal = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: unknown) =>
      data as {
        sessionId: string
        invitedUsername: string
        userId: string
        accessToken: string
        permissionType?: 'read' | 'write'
      }
  )
  .handler(async ({ data }) => {
    // Only session owner can invite
    await requireSessionOwnership(data.sessionId, data.userId, data.accessToken)

    // Use service role client for user lookup (can access user_profiles_with_email view)
    const supabase = getServiceRoleSupabaseClient()

    const inviteInput = data.invitedUsername.trim()
    let invitedUserId: string | null = null

    // Check if input looks like an email
    if (inviteInput.includes('@')) {
      // Look up user by email using the view
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles_with_email')
        .select('id')
        .eq('email', inviteInput)
        .single()

      if (profileError) {
        throw new Error('User not found with that email')
      }
      invitedUserId = profile.id
    } else {
      // Look up user by username
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('username', inviteInput)
        .single()

      if (profileError) {
        throw new Error('User not found with that username')
      }
      invitedUserId = profile.id
    }

    // Prevent inviting yourself
    if (invitedUserId === data.userId) {
      throw new Error('You cannot invite yourself')
    }

    // Grant permission
    const { data: permission, error } = await supabase
      .from('terminal_permissions')
      .insert({
        session_id: data.sessionId,
        user_id: invitedUserId,
        granted_by: data.userId,
        permission_type: data.permissionType ?? 'read',
      })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        throw new Error('User already has access to this session')
      }
      throw new Error(`Failed to grant permission: ${error.message}`)
    }

    return permission
  })

/**
 * Revoke a user's access to a terminal session
 */
export const revokeTerminalAccess = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: unknown) =>
      data as {
        sessionId: string
        revokeUserId: string
        userId: string
        accessToken: string
      }
  )
  .handler(async ({ data }) => {
    // Only session owner can revoke
    await requireSessionOwnership(
      data.sessionId,
      data.userId,
      data.accessToken
    )

    const supabase = getAuthenticatedSupabaseClient(data.accessToken)

    const { error } = await supabase
      .from('terminal_permissions')
      .delete()
      .eq('session_id', data.sessionId)
      .eq('user_id', data.revokeUserId)

    if (error) {
      throw new Error(`Failed to revoke permission: ${error.message}`)
    }

    return { success: true }
  })

/**
 * Update a user's permission type for a terminal session (owner only)
 */
export const updateTerminalPermission = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: unknown) =>
      data as {
        sessionId: string
        targetUserId: string
        permissionType: 'read' | 'write'
        userId: string
        accessToken: string
      }
  )
  .handler(async ({ data }) => {
    // Only session owner can update permissions
    await requireSessionOwnership(
      data.sessionId,
      data.userId,
      data.accessToken
    )

    const supabase = getAuthenticatedSupabaseClient(data.accessToken)

    const { error } = await supabase
      .from('terminal_permissions')
      .update({ permission_type: data.permissionType })
      .eq('session_id', data.sessionId)
      .eq('user_id', data.targetUserId)

    if (error) {
      throw new Error(`Failed to update permission: ${error.message}`)
    }

    return { success: true }
  })

/**
 * List all users with access to a terminal session (owner only)
 */
export const listTerminalPermissions = createServerFn({
  method: 'GET',
})
  .inputValidator(
    (data: unknown) =>
      data as { sessionId: string; userId: string; accessToken: string }
  )
  .handler(async ({ data }): Promise<TerminalPermission[]> => {
    // Only session owner can list permissions
    await requireSessionOwnership(
      data.sessionId,
      data.userId,
      data.accessToken
    )

    const supabase = getAuthenticatedSupabaseClient(data.accessToken)

    const { data: queryData, error } = await supabase
      .from('terminal_permissions')
      .select(
        `
        id,
        session_id,
        user_id,
        granted_by,
        permission_type,
        created_at,
        user_profiles!terminal_permissions_user_id_fkey (
          username,
          avatar_url
        )
      `
      )
      .eq('session_id', data.sessionId)

    if (error) {
      throw new Error(`Failed to fetch permissions: ${error.message}`)
    }

    return queryData as unknown as TerminalPermission[]
  })

/**
 * List all users who have access to a session (for presence display)
 * Anyone with access can see who else has access
 */
export const listSessionUsers = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: unknown) =>
      data as { sessionId: string; userId: string; accessToken: string }
  )
  .handler(async ({ data }) => {
    console.log('[listSessionUsers] Fetching users for session:', data.sessionId)

    // Require at least read access (not just owner)
    await requireSessionAccess(
      data.sessionId,
      data.userId,
      data.accessToken
    )

    // Use service role client to bypass RLS after verifying access
    const supabase = getServiceRoleSupabaseClient()

    // Fetch invited users (without trying to use foreign key relationship)
    const { data: permissions, error } = await supabase
      .from('terminal_permissions')
      .select('user_id, permission_type')
      .eq('session_id', data.sessionId)

    console.log('[listSessionUsers] Permissions query result:', { permissions, error })

    if (error) {
      console.error('[listSessionUsers] Error fetching permissions:', error)
      throw new Error(`Failed to fetch session users: ${error.message}`)
    }

    if (permissions.length === 0) {
      console.log('[listSessionUsers] No permissions found')
      return []
    }

    // Fetch user profiles separately
    const userIds = permissions.map(p => p.user_id)
    const { data: profiles, error: profileError } = await supabase
      .from('user_profiles')
      .select('id, username, avatar_url')
      .in('id', userIds)

    console.log('[listSessionUsers] Profiles query result:', { profiles, profileError })

    if (profileError) {
      console.error('[listSessionUsers] Error fetching profiles:', profileError)
      throw new Error(`Failed to fetch user profiles: ${profileError.message}`)
    }

    // Merge permissions with profiles
    const profileMap = new Map(profiles.map(p => [p.id, p]))
    const result = permissions.map(p => {
      const profile = profileMap.get(p.user_id)
      return {
        user_id: p.user_id,
        permission_type: p.permission_type,
        user_profiles: profile
          ? { username: profile.username, avatar_url: profile.avatar_url }
          : undefined,
      }
    })

    console.log('[listSessionUsers] Returning merged data:', result)
    return result
  })

/**
 * List terminal sessions owned by or shared with the user
 */
export const listUserTerminalSessions = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: unknown) => data as { userId: string; accessToken: string }
  )
  .handler(async ({ data }) => {
    try {
      // Run startup cleanup to mark stale sessions as error (await to ensure cleanup completes)
      await TerminalManager.cleanupStaleSessionsOnStartup()

      console.log('[listUserTerminalSessions] Fetching sessions for user:', data.userId)
      const supabase = getAuthenticatedSupabaseClient(data.accessToken)

    // Fetch sessions created by the user
    const { data: ownedSessions, error: ownedError } = await supabase
      .from('terminal_sessions')
      .select('*')
      .eq('creator_id', data.userId)
      .order('created_at', { ascending: false })

    if (ownedError) {
      throw new Error(`Failed to fetch owned sessions: ${ownedError.message}`)
    }

    // Fetch creator profiles for owned sessions
    const creatorIds = [...new Set(ownedSessions.map(s => s.creator_id).filter(Boolean))]
    const { data: ownedProfiles } = await supabase
      .from('user_profiles')
      .select('id, username, avatar_url')
      .in('id', creatorIds.length > 0 ? creatorIds : [''])

    const profileMap = new Map(ownedProfiles?.map(p => [p.id, p]) || [])

    // Fetch sessions where user has been invited
    const { data: permissions, error: permError } = await supabase
      .from('terminal_permissions')
      .select('permission_type, session_id, terminal_sessions(*)')
      .eq('user_id', data.userId)
      .order('created_at', { ascending: false })

    if (permError) {
      throw new Error(`Failed to fetch invited sessions: ${permError.message}`)
    }

    // Get invited sessions with their permission types and creator profiles
    const invitedEntries = permissions
      .map(p => ({
        session: p.terminal_sessions as unknown as TerminalSession | null,
        permissionType: p.permission_type as 'read' | 'write',
      }))
      .filter((entry): entry is { session: TerminalSession; permissionType: 'read' | 'write' } =>
        entry.session !== null
      )

    const invitedCreatorIds = [...new Set(invitedEntries.map(e => e.session.creator_id).filter(Boolean))]
    const { data: invitedProfiles } = await supabase
      .from('user_profiles')
      .select('id, username, avatar_url')
      .in('id', invitedCreatorIds.length > 0 ? invitedCreatorIds : [''])

    const invitedProfileMap = new Map(invitedProfiles?.map(p => [p.id, p]) || [])

    // Transform data to include access level and creator username
    const ownedWithAccess = ownedSessions.map(session => {
      const profile = profileMap.get(session.creator_id)
      return {
        ...session,
        accessLevel: 'owner' as const,
        creator_username: profile?.username || 'Unknown',
        user_profiles: profile,
      }
    })

    const invitedWithAccess = invitedEntries.map(({ session, permissionType }) => {
      const profile = invitedProfileMap.get(session.creator_id)
      return {
        ...session,
        accessLevel: permissionType,
        creator_username: profile?.username || 'Unknown',
        user_profiles: profile,
      }
    })

      console.log('[listUserTerminalSessions] Returning data:', {
        ownedCount: ownedWithAccess.length,
        invitedCount: invitedWithAccess.length,
      })

      return {
        owned: ownedWithAccess,
        invited: invitedWithAccess,
      }
    } catch (error) {
      console.error('[listUserTerminalSessions] Error:', error)
      // Return empty arrays instead of throwing to prevent UI crash
      return {
        owned: [],
        invited: [],
      }
    }
  })
