import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { Terminal, Users, Loader2, Lock, Pencil, Clock, User, XCircle, Plus } from 'lucide-react'
import {
  createTerminalSession,
  listUserTerminalSessions,
  closeTerminalSession
} from '../../server/terminal-sessions'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Badge } from '#/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog'
import { useAuth } from '#/contexts/AuthContext'
import { supabase } from '#/lib/supabase'
import type { SessionWithAccess } from '#/types/terminal'

export const Route = createFileRoute('/terminal/')({
  component: TerminalIndexPage,
})

function TerminalIndexPage() {
  const navigate = useNavigate()
  const router = useRouter()
  const { auth: user, isAuthLoading } = useAuth()

  // Create session state
  const [isCreating, setIsCreating] = useState(false)

  // Sessions list state
  const [ownedSessions, setOwnedSessions] = useState<SessionWithAccess[]>([])
  const [invitedSessions, setInvitedSessions] = useState<SessionWithAccess[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [closeDialogOpen, setCloseDialogOpen] = useState(false)
  const [sessionToClose, setSessionToClose] = useState<string | null>(null)
  const [realtimeStatus, setRealtimeStatus] = useState<'connected' | 'connecting' | 'disconnected'>('connecting')

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.history.push('/')
    }
  }, [user, isAuthLoading, router])

  // Fetch sessions function
  const fetchSessions = async () => {
    if (!user?.id) return

    try {
      const {
        data: { session: authSession },
      } = await supabase.auth.getSession()

      if (!authSession?.access_token) {
        throw new Error('No access token available')
      }

      const data = await listUserTerminalSessions({
        data: {
          userId: user.id,
          accessToken: authSession.access_token,
        },
      })

      console.log('[Terminal] Received data:', data)

      setOwnedSessions(data.owned)
      setInvitedSessions(data.invited)
    } catch (err) {
      console.error('Failed to fetch sessions:', err)
      setError(err instanceof Error ? err.message : 'Failed to load sessions')
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch sessions on mount
  useEffect(() => {
    if (!isAuthLoading && user) {
      fetchSessions()
    }
  }, [user, isAuthLoading])

  // Set up real-time subscriptions for session changes
  useEffect(() => {
    if (!user?.id) return

    console.log('[Terminal] Setting up real-time subscriptions')

    // Create a channel for postgres changes
    const channel = supabase
      .channel('sessions-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'terminal_sessions',
          filter: `creator_id=eq.${user.id}`, // Only owned sessions
        },
        (payload) => {
          console.log('[Terminal] terminal_sessions change:', payload)
          // Refetch to get updated data with profiles
          fetchSessions()
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'terminal_permissions',
          filter: `user_id=eq.${user.id}`, // Only sessions shared with this user
        },
        (payload) => {
          console.log('[Terminal] terminal_permissions change detected!', payload)
          console.log('[Terminal] Event type:', payload.eventType)
          console.log('[Terminal] New record:', payload.new)
          console.log('[Terminal] Old record:', payload.old)
          // Refetch to get updated shared sessions
          fetchSessions()
        }
      )
      .subscribe((status) => {
        console.log('[Terminal] Subscription status:', status)
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected')
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeStatus('disconnected')
        } else {
          setRealtimeStatus('disconnected')
        }
      })

    // Cleanup subscription on unmount
    return () => {
      console.log('[Terminal] Cleaning up real-time subscriptions')
      supabase.removeChannel(channel)
    }
  }, [user?.id])

  // Show loading while checking auth
  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-lime-400 animate-spin" />
      </div>
    )
  }

  // Don't render if not authenticated
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-8">
        <Card className="max-w-md border-slate-700/50">
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              You need to sign in to access terminal sessions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-400">
              Redirecting to home page...
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Show error if fetch failed
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-8">
        <Card className="max-w-md border-slate-700/50">
          <CardHeader>
            <CardTitle>Error Loading Sessions</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => window.location.reload()}
              variant="gradient"
              className="w-full"
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handleCreateSession = async () => {
    setIsCreating(true)

    try {
      const {
        data: { session: authSession },
      } = await supabase.auth.getSession()

      if (!authSession?.access_token) {
        throw new Error('No access token available. Please sign in again.')
      }

      if (!user.id) {
        throw new Error('No user ID available. Please sign in again.')
      }

      const session = await createTerminalSession({
        data: {
          cols: 80,
          rows: 24,
          userId: user.id,
          accessToken: authSession.access_token,
        },
      })

      console.log('[Terminal] Session created:', session.id)
      navigate({ to: `/terminal/${session.id}` })
    } catch (err) {
      console.error('Failed to create session:', err)
      alert(
        `Failed to create terminal session: ${err instanceof Error ? err.message : 'Unknown error'}`
      )
      setIsCreating(false)
    }
  }

  const handleCloseSession = async (sessionId: string) => {
    try {
      const {
        data: { session: authSession },
      } = await supabase.auth.getSession()

      if (!authSession?.access_token || !user.id) {
        throw new Error('Authentication required')
      }

      await closeTerminalSession({
        data: {
          sessionId,
          userId: user.id,
          accessToken: authSession.access_token,
        },
      })

      // Refetch sessions from database to get updated status
      await fetchSessions()
      setCloseDialogOpen(false)
      setSessionToClose(null)
    } catch (err) {
      console.error('Failed to close session:', err)
      alert(
        `Failed to close session: ${err instanceof Error ? err.message : 'Unknown error'}`
      )
    }
  }

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 1) return 'just now'
    if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`
    if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`
    return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`
  }

  const statusVariants: Record<string, 'success' | 'secondary' | 'destructive'> = {
    active: 'success',
    closed: 'secondary',
    error: 'destructive',
  }

  const SessionCard = ({
    session,
    isOwner,
  }: {
    session: SessionWithAccess
    isOwner: boolean
  }) => {
    const isErrored = session.status === 'error'
    const isClosed = session.status === 'closed'
    const canAccess = session.status === 'active'

    return (
    <Card
      className={`border-slate-700/50 transition-all ${
        canAccess ? 'hover:border-lime-500/30 cursor-pointer' : 'opacity-75'
      } group`}
      onClick={() => {
        if (canAccess) {
          navigate({ to: `/terminal/${session.id}` })
        }
      }}
    >
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-lime-500/20 to-emerald-500/20 border border-lime-500/30 group-hover:scale-110 transition-transform">
            <Terminal className="w-6 h-6 text-lime-400" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-mono text-sm text-gray-400 mb-1">
                  {session.id.slice(0, 8)}...
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant={statusVariants[session.status]}>
                    {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                  </Badge>
                  {session.accessLevel === 'read' && (
                    <Badge variant="warning" className="flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      Read-Only
                    </Badge>
                  )}
                  {session.accessLevel === 'write' && (
                    <Badge variant="destructive" className="flex items-center gap-1">
                      <Pencil className="w-3 h-3" />
                      Write
                    </Badge>
                  )}
                </div>
              </div>

              {isOwner && session.status === 'active' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={e => {
                    e.stopPropagation()
                    setSessionToClose(session.id)
                    setCloseDialogOpen(true)
                  }}
                  className="hover:bg-red-500/20 hover:text-red-400"
                >
                  <XCircle className="w-4 h-4" />
                  Close
                </Button>
              )}
            </div>

            <div className="space-y-1 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>Created {formatRelativeTime(session.created_at)}</span>
              </div>
              {!isOwner && (
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  <span>Owner: {session.creator_username}</span>
                </div>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              {canAccess ? (
                <Button
                  variant="gradient"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={e => {
                    e.stopPropagation()
                    navigate({ to: `/terminal/${session.id}` })
                  }}
                >
                  View Session
                </Button>
              ) : (
                <div className="text-sm text-gray-500">
                  {isErrored && '⚠️ Session terminated - create a new one'}
                  {isClosed && 'Session closed'}
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-8">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-lime-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse [animation-delay:1s]" />
      </div>

      <div className="max-w-6xl mx-auto relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-10 animate-fade-in">
          <div className="flex items-center gap-5">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-lime-500/20 to-emerald-500/20 border border-lime-500/30 shadow-lg shadow-lime-500/20">
              <Terminal className="w-12 h-12 text-lime-400 drop-shadow-[0_0_12px_rgba(163,230,53,0.6)]" />
            </div>
            <div>
              <h1 className="text-5xl font-bold text-white mb-2 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                Terminal Sessions
              </h1>
              <p className="text-gray-400">Create and manage your terminal sessions</p>
            </div>
          </div>

          {/* Real-time status indicator */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/50 border border-slate-700/50">
            <div
              className={`w-2 h-2 rounded-full ${
                realtimeStatus === 'connected'
                  ? 'bg-lime-400 animate-pulse'
                  : realtimeStatus === 'connecting'
                  ? 'bg-yellow-400 animate-pulse'
                  : 'bg-red-400'
              }`}
            />
            <span className="text-xs text-gray-400">
              {realtimeStatus === 'connected'
                ? 'Live'
                : realtimeStatus === 'connecting'
                ? 'Connecting...'
                : 'Offline'}
            </span>
          </div>
        </div>

        {/* Create New Session Card */}
        <Card className="mb-8 border-slate-700/50 hover:border-lime-500/30 transition-all">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Plus className="w-5 h-5" />
              Create New Session
            </CardTitle>
            <CardDescription>
              Start a new terminal session that can be shared with others in real-time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleCreateSession}
              disabled={isCreating}
              variant="gradient"
              size="lg"
              className="w-full sm:w-auto"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Terminal className="w-5 h-5" />
                  Create Terminal Session
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Owned Sessions */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
            <Terminal className="w-6 h-6 text-lime-400" />
            My Sessions
          </h2>

          {ownedSessions.length === 0 ? (
            <Card className="border-slate-700/50">
              <CardContent className="p-12 text-center">
                <div className="p-6 rounded-2xl bg-gradient-to-br from-lime-500/20 to-emerald-500/20 border border-lime-500/30 inline-block mb-4">
                  <Terminal className="w-16 h-16 text-lime-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  No Terminal Sessions Yet
                </h3>
                <p className="text-gray-400">
                  Create your first terminal session above to get started
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {ownedSessions.map(session => (
                <SessionCard key={session.id} session={session} isOwner={true} />
              ))}
            </div>
          )}
        </div>

        {/* Shared Sessions */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
            <Users className="w-6 h-6 text-lime-400" />
            Shared with Me
          </h2>

          {invitedSessions.length === 0 ? (
            <Card className="border-slate-700/50">
              <CardContent className="p-12 text-center">
                <div className="p-6 rounded-2xl bg-gradient-to-br from-lime-500/20 to-emerald-500/20 border border-lime-500/30 inline-block mb-4">
                  <Users className="w-16 h-16 text-lime-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  No Shared Sessions
                </h3>
                <p className="text-gray-400">
                  Sessions shared with you will appear here
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {invitedSessions.map(session => (
                <SessionCard key={session.id} session={session} isOwner={false} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Close Confirmation Dialog */}
      <AlertDialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close Terminal Session?</AlertDialogTitle>
            <AlertDialogDescription>
              This will close the terminal session and disconnect all users. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (sessionToClose) {
                  handleCloseSession(sessionToClose)
                }
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Close Session
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
