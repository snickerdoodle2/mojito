import { createFileRoute, useParams, Link, useRouter } from '@tanstack/react-router'
import { TerminalWrapper } from '../../components/TerminalWrapper'
import { ArrowLeft, Share2, CheckCircle, Terminal, Loader2 } from 'lucide-react'
import { useState, useEffect } from 'react'
import { Button } from '#/components/ui/button'
import { Badge } from '#/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#/components/ui/card'
import { useAuth } from '#/contexts/AuthContext'

export const Route = createFileRoute('/terminal/$sessionId')({
  component: TerminalSessionPage,
})

function TerminalSessionPage() {
  const { sessionId } = useParams({ from: '/terminal/$sessionId' })
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const { auth: user, isAuthLoading } = useAuth()

  // Redirect if not authenticated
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

  // Don't render if not authenticated
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-8">
        <Card className="max-w-md border-slate-700/50">
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              You need to sign in to view terminal sessions.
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

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/terminal/${sessionId}`
      : ''

  const copyShareLink = async () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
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
                <Badge variant="success" className="animate-pulse">
                  Connected
                </Badge>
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

      {/* Terminal */}
      <div className="flex-1 overflow-hidden p-4">
        <div className="h-full rounded-xl border border-slate-700/50 overflow-hidden shadow-2xl bg-slate-950">
          <TerminalWrapper sessionId={sessionId} autoCreate={false} />
        </div>
      </div>
    </div>
  )
}
