import { useState, useEffect, useCallback } from 'react'
import { Users, User, Crown, Circle } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './ui/card'
import { Badge } from './ui/badge'
import { listSessionUsers } from '../server/terminal-sessions'
import { supabase } from '../lib/supabase'

interface SessionUser {
  user_id: string
  permission_type: string
  user_profiles?: {
    username: string
    avatar_url: string | null
  }
}

interface TerminalUsersProps {
  sessionId: string
  userId: string
  accessToken: string
  creatorId: string
  creatorUsername?: string
}

interface PresenceState {
  user_id: string
  username: string
  joined_at: string
}

export function TerminalUsers({
  sessionId,
  userId,
  accessToken,
  creatorId,
  creatorUsername,
}: TerminalUsersProps) {
  const [sessionUsers, setSessionUsers] = useState<SessionUser[]>([])
  const [presenceState, setPresenceState] = useState<Record<string, PresenceState>>({})
  const [isLoading, setIsLoading] = useState(true)

  // Fetch users who have access (anyone with access can see this)
  const fetchUsers = useCallback(async () => {
    console.log('[TerminalUsers] Fetching users...')
    try {
      const result = await listSessionUsers({
        data: {
          sessionId,
          userId,
          accessToken,
        },
      })
      setSessionUsers(result)
      console.log('[TerminalUsers] Loaded session users:', result)
    } catch (err) {
      console.error('Failed to load session users:', err)
    } finally {
      setIsLoading(false)
    }
  }, [sessionId, userId, accessToken])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // Set up real-time subscription for permissions changes
  useEffect(() => {
    if (!sessionId) {
      console.log('[TerminalUsers] No sessionId, skipping subscription')
      return
    }

    console.log('[TerminalUsers] Setting up permissions change subscription for session:', sessionId)

    const permissionsChannel = supabase
      .channel(`permissions-changes:${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'terminal_permissions',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          console.log('[TerminalUsers] ✅ Permissions changed!', payload)
          console.log('[TerminalUsers] Event type:', payload.eventType)
          console.log('[TerminalUsers] New data:', payload.new)
          console.log('[TerminalUsers] Old data:', payload.old)
          console.log('[TerminalUsers] Refetching users...')
          // Refetch users list when permissions change
          fetchUsers()
        }
      )
      .subscribe((status) => {
        console.log('[TerminalUsers] Permissions subscription status:', status)
        if (status === 'SUBSCRIBED') {
          console.log('[TerminalUsers] ✅ Successfully subscribed to permissions changes')
        } else if (status === 'CHANNEL_ERROR') {
          console.error('[TerminalUsers] ❌ Channel error')
        }
      })

    return () => {
      console.log('[TerminalUsers] Cleaning up permissions subscription')
      supabase.removeChannel(permissionsChannel)
    }
  }, [sessionId, fetchUsers])

  // Set up presence tracking
  useEffect(() => {
    console.log('[TerminalUsers] Setting up presence for session:', sessionId)

    const channel = supabase.channel(`terminal-presence:${sessionId}`, {
      config: {
        presence: {
          key: userId,
        },
      },
    })

    // Track presence
    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        console.log('[TerminalUsers] Presence sync:', state)

        // Convert to flat object for easier access
        const flatState: Record<string, PresenceState> = {}
        Object.entries(state).forEach(([key, presences]) => {
          if (presences && presences.length > 0) {
            flatState[key] = presences[0] as PresenceState
          }
        })
        setPresenceState(flatState)
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        console.log('[TerminalUsers] User joined:', key, newPresences)
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        console.log('[TerminalUsers] User left:', key, leftPresences)
      })
      .subscribe(async (status) => {
        console.log('[TerminalUsers] Presence subscription status:', status)
        if (status === 'SUBSCRIBED') {
          // Track current user's presence
          const presenceData = {
            user_id: userId,
            username: 'Current User', // We'll get this from user profile if needed
            joined_at: new Date().toISOString(),
          }

          const trackStatus = await channel.track(presenceData)
          console.log('[TerminalUsers] Tracking presence:', trackStatus)
        }
      })

    return () => {
      console.log('[TerminalUsers] Cleaning up presence')
      channel.untrack()
      supabase.removeChannel(channel)
    }
  }, [sessionId, userId])

  // Build list of all users (creator + invited)
  const allUsers = [
    {
      id: creatorId,
      username: creatorUsername || 'Session Owner',
      isOwner: true,
      isCurrentUser: creatorId === userId,
    },
    ...sessionUsers.map(u => ({
      id: u.user_id,
      username: u.user_profiles?.username || 'Unknown User',
      isOwner: false,
      isCurrentUser: u.user_id === userId,
    })),
  ]

  const attachedCount = Object.keys(presenceState).length

  return (
    <Card className="border-slate-700/50 bg-slate-900/50">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-lime-400" />
            Current Users
          </div>
          <Badge variant="info" className="flex items-center gap-1.5">
            <Circle className="w-2 h-2 fill-lime-400 text-lime-400" />
            {attachedCount} attached
          </Badge>
        </CardTitle>
        <CardDescription>
          Users with access to this session
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-sm text-gray-400 text-center py-4">
            Loading users...
          </div>
        ) : (
          <div className="space-y-2">
            {allUsers.map(user => {
              const isAttached = presenceState[user.id] !== undefined

              return (
                <div
                  key={user.id}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                    isAttached
                      ? 'bg-lime-500/10 border border-lime-500/30'
                      : 'bg-slate-800/50 border border-slate-700/50'
                  }`}
                >
                  <div className="relative">
                    <div
                      className={`p-2 rounded-lg ${
                        isAttached
                          ? 'bg-lime-500/20 text-lime-400'
                          : 'bg-slate-700/50 text-gray-400'
                      }`}
                    >
                      <User className="w-4 h-4" />
                    </div>
                    {isAttached && (
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-lime-400 rounded-full border-2 border-slate-900 animate-pulse" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-medium ${
                        isAttached ? 'text-white' : 'text-gray-400'
                      }`}>
                        {user.username}
                      </span>
                      {user.isOwner && (
                        <Crown className="w-3.5 h-3.5 text-yellow-500" title="Session Owner" />
                      )}
                      {user.isCurrentUser && (
                        <Badge variant="secondary" className="text-xs">You</Badge>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">
                      {isAttached ? (
                        <span className="text-lime-400 font-medium">Attached</span>
                      ) : (
                        <span>Not attached</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {!isLoading && allUsers.length === 1 && (
          <div className="text-sm text-gray-400 text-center py-4 mt-2">
            No other users have been invited yet
          </div>
        )}
      </CardContent>
    </Card>
  )
}
