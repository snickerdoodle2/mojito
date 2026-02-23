import { createFileRoute, useNavigate, redirect, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { Terminal, ArrowRight, Check, Loader2 } from 'lucide-react'
import { createTerminalSession, testServerParams } from '../../server/terminal-sessions'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Badge } from '#/components/ui/badge'
import { useAuth } from '#/contexts/AuthContext'
import { supabase } from '#/lib/supabase'

export const Route = createFileRoute('/terminal/')({
  component: TerminalIndexPage,
})

function TerminalIndexPage() {
  const navigate = useNavigate()
  const router = useRouter()
  const [isCreating, setIsCreating] = useState(false)
  const { auth: user, isAuthLoading } = useAuth()

  // Redirect if not authenticated (client-side check)
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.history.push('/')
    }
  }, [user, isAuthLoading, router])

  // Show loading while checking auth
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-lime-400 animate-spin" />
      </div>
    )
  }

  // Don't render if not authenticated (show message instead)
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-8">
        <Card className="max-w-md border-slate-700/50">
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              You need to sign in to create terminal sessions.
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

  const testAuth = async () => {
    console.log('=== AUTH TEST ===')
    console.log('1. User from context:', user)
    const { data, error } = await supabase.auth.getSession()
    console.log('2. Session from Supabase:', data.session)
    console.log('3. Has access token:', !!data.session?.access_token)
    console.log('4. User ID:', data.session?.user?.id)
    console.log('5. Error:', error)

    // Test server function parameter passing
    if (data.session?.access_token && user?.id) {
      console.log('6. Testing server function params...')
      try {
        const result = await testServerParams({
          data: {
            userId: user.id,
            accessToken: data.session.access_token,
          },
        })
        console.log('7. Server received:', result)
      } catch (err) {
        console.error('8. Server test failed:', err)
      }
    }

    alert('Check console for auth info')
  }

  const handleCreateSession = async () => {
    setIsCreating(true)

    try {
      // Debug: Check user state
      console.log('[handleCreateSession] User:', { id: user?.id, email: user?.email })

      // Get access token
      const {
        data: { session: authSession },
        error: sessionError,
      } = await supabase.auth.getSession()

      console.log('[handleCreateSession] Auth session:', {
        hasSession: !!authSession,
        hasToken: !!authSession?.access_token,
        error: sessionError,
      })

      if (!authSession?.access_token) {
        throw new Error('No access token available. Please sign in again.')
      }

      if (!user?.id) {
        throw new Error('No user ID available. Please sign in again.')
      }

      console.log('[handleCreateSession] Creating session with auth...')

      const session = await createTerminalSession({
        data: {
          cols: 80,
          rows: 24,
          userId: user.id,
          accessToken: authSession.access_token,
        },
      })

      console.log('[handleCreateSession] Session created:', session.id)
      navigate({ to: `/terminal/${session.id}` })
    } catch (error) {
      console.error('Failed to create session:', error)
      alert(
        `Failed to create terminal session: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
      setIsCreating(false)
    }
  }

  const features = [
    'Real-time terminal output synchronization',
    'Multiple viewers can watch the same session',
    'All connected clients can send commands',
    'Session history buffered for late joiners',
    'Powered by Supabase Realtime Channels',
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-8">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-lime-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse [animation-delay:1s]" />
      </div>

      <div className="max-w-4xl mx-auto relative">
        <div className="flex items-center gap-5 mb-10 animate-fade-in">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-lime-500/20 to-emerald-500/20 border border-lime-500/30 shadow-lg shadow-lime-500/20">
            <Terminal className="w-12 h-12 text-lime-400 drop-shadow-[0_0_12px_rgba(163,230,53,0.6)]" />
          </div>
          <div>
            <h1 className="text-5xl font-bold text-white mb-2 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              Shared Terminal
            </h1>
            <p className="text-gray-400">Real-time collaborative terminal sessions</p>
          </div>
        </div>

        <Card className="mb-8 border-slate-700/50 hover:border-lime-500/30 transition-all animate-fade-in-delay-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-3">
                Create a New Terminal Session
                <Badge variant="info" className="animate-pulse">
                  Live
                </Badge>
              </CardTitle>
            </div>
            <CardDescription className="text-base">
              Start a new terminal session that can be shared with others in
              real-time. All participants will see the same output and can send
              commands.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Button
                onClick={handleCreateSession}
                disabled={isCreating}
                variant="gradient"
                size="lg"
                className="flex-1 sm:flex-initial"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Creating Session...
                  </>
                ) : (
                  <>
                    Create Terminal Session
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </Button>
              <Button
                onClick={testAuth}
                variant="outline"
                size="lg"
                className="hidden sm:inline-flex"
              >
                Test Auth
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-700/50 animate-fade-in-delay-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-lime-400" />
              Features
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {features.map((feature, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 group animate-fade-in-up"
                  style={{ animationDelay: `${(index + 3) * 100}ms` }}
                >
                  <div className="mt-0.5 p-1 rounded-full bg-lime-500/20 group-hover:bg-lime-500/30 transition-colors">
                    <Check className="w-4 h-4 text-lime-400" />
                  </div>
                  <span className="text-gray-300 group-hover:text-white transition-colors">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Sparkles({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" />
      <path d="M19 17v4" />
      <path d="M3 5h4" />
      <path d="M17 19h4" />
    </svg>
  )
}
