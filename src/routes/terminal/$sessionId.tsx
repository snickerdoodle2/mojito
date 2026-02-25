import { createFileRoute, useParams, Link, useRouter } from '@tanstack/react-router'
import { TerminalWrapper } from '../../components/TerminalWrapper'
import { TerminalInvitations } from '../../components/TerminalInvitations'
import { TerminalUsers } from '../../components/TerminalUsers'
import { ArrowLeft, Share2, CheckCircle, Terminal, Loader2, Lock } from 'lucide-react'
import { useState, useEffect } from 'react'
import { Button } from '#/components/ui/button'
import { Badge } from '#/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#/components/ui/card'
import { useAuth } from '#/contexts/AuthContext'
import { supabase } from '#/lib/supabase'
import { getTerminalSession } from '#/server/terminal-sessions'
import type { TerminalSessionWithAccess } from '#/types/terminal'

export const Route = createFileRoute('/terminal/$sessionId')({
  component: TerminalSessionPage,
})

function TerminalSessionPage() {
  const { sessionId } = useParams({ from: '/terminal/$sessionId' })
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const { auth: user, isAuthLoading } = useAuth()
  const [session, setSession] = useState<TerminalSessionWithAccess | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [creatorUsername, setCreatorUsername] = useState<string | null>(null)

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.history.push('/')
    }
  }, [user, isAuthLoading, router])

  // Fetch session and check access
  useEffect(() => {
    const fetchSession = async () => {
      if (!user?.id) return

      try {
        const {
          data: { session: authSession },
        } = await supabase.auth.getSession()

        if (!authSession?.access_token) {
          throw new Error('No access token available')
        }

        setAccessToken(authSession.access_token)

        const sessionData = await getTerminalSession({
          data: {
            sessionId,
            userId: user.id,
            accessToken: authSession.access_token,
          },
        })

        console.log('[SessionPage] Session data:', {
          sessionId: sessionData.id,
          accessLevel: sessionData.accessLevel,
          creatorId: sessionData.creator_id,
          currentUserId: user.id,
          isOwner: sessionData.creator_id === user.id,
        })

        setSession(sessionData)

        // Fetch creator username
        if (sessionData.creator_id) {
          const { data: creatorProfile } = await supabase
            .from('user_profiles')
            .select('username')
            .eq('id', sessionData.creator_id)
            .single()

          if (creatorProfile) {
            setCreatorUsername(creatorProfile.username)
          }
        }
      } catch (err) {
        console.error('Failed to fetch session:', err)
        setSessionError(
          err instanceof Error ? err.message : 'Failed to load session'
        )
      } finally {
        setSessionLoading(false)
      }
    }

    if (!isAuthLoading && user) {
      fetchSession()
    }
  }, [user, isAuthLoading, sessionId])

  // Show loading while checking auth or session
  if (isAuthLoading || sessionLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-lime-400 animate-spin" />
      </div>
    )
  }

  // Show error if session fetch failed
  if (sessionError || !session || !accessToken || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-8">
        <Card className="max-w-md border-slate-700/50">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              {sessionError || 'You do not have access to this terminal session.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/terminal">
              <Button variant="gradient" className="w-full">
                <ArrowLeft className="w-4 h-4" />
                Back to Terminal
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Block access to errored or closed sessions
  if (session.status === 'error' || session.status === 'closed') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-8">
        <Card className="max-w-md border-slate-700/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-red-400" />
              {session.status === 'error' ? 'Session Terminated' : 'Session Closed'}
            </CardTitle>
            <CardDescription>
              {session.status === 'error'
                ? 'This terminal session was terminated (likely due to server restart). The shell process is no longer running.'
                : 'This terminal session has been closed by the owner.'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/terminal">
              <Button variant="gradient" className="w-full">
                <Terminal className="w-4 h-4" />
                Create New Session
              </Button>
            </Link>
            <Link to="/sessions">
              <Button variant="outline" className="w-full">
                <ArrowLeft className="w-4 h-4" />
                View All Sessions
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }


  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/terminal/${sessionId}`
      : ''

  const copyShareLink = async () => {
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="h-screen flex flex-col bg-gradient-to-b from-slate-950 to-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-slate-900/80 backdrop-blur-lg border-b border-slate-700/50 shadow-lg">
        <div className="flex items-center gap-4">
          <Link to="/terminal">
            <Button
              variant="ghost"
              size="icon"
              className="hover:bg-slate-800 hover:text-lime-400 transition-all"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>

          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-lime-500/20 to-emerald-500/20 border border-lime-500/30">
              <Terminal className="w-5 h-5 text-lime-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white flex items-center gap-2">
                Terminal Session
                {session.accessLevel === 'read' && (
                  <Badge variant="warning" className="flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Read-Only
                  </Badge>
                )}
                {session.accessLevel === 'write' && (
                  <Badge variant="destructive" className="flex items-center gap-1">
                    Write Access
                  </Badge>
                )}
              </h1>
              <p className="text-xs text-gray-500 font-mono">
                {sessionId.slice(0, 8)}...
              </p>
            </div>
          </div>
        </div>

        <Button
          onClick={copyShareLink}
          variant={copied ? 'outline' : 'gradient'}
          size="default"
          className={copied ? 'border-green-500 text-green-500' : ''}
        >
          {copied ? (
            <>
              <CheckCircle className="w-4 h-4" />
              Copied!
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" />
              Share Link
            </>
          )}
        </Button>
      </div>

      {/* Terminal and Invitations */}
      <div className="flex-1 overflow-hidden p-4 flex gap-4">
        {/* Terminal */}
        <div className="flex-1 rounded-xl border border-slate-700/50 overflow-hidden shadow-2xl bg-slate-950">
          <TerminalWrapper
            sessionId={sessionId}
            autoCreate={false}
            readOnly={session.accessLevel === 'read'}
            userId={user.id}
            accessToken={accessToken}
          />
        </div>

        {/* Sidebar */}
        <div className="w-80 overflow-auto space-y-4">
          {/* Current Users List */}
          <TerminalUsers
            sessionId={sessionId}
            userId={user.id}
            accessToken={accessToken}
            creatorId={session.creator_id ?? ''}
            creatorUsername={creatorUsername || undefined}
          />

          {/* Invitations (Owner Only) */}
          {session.accessLevel === 'owner' && (
            <TerminalInvitations
              sessionId={sessionId}
              userId={user.id}
              accessToken={accessToken}
            />
          )}
        </div>
      </div>
    </div>
  )
}
