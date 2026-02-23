import { createFileRoute, useParams, Link } from '@tanstack/react-router'
import { TerminalWrapper } from '../../components/TerminalWrapper'
import { ArrowLeft, Share2, CheckCircle } from 'lucide-react'
import { useState } from 'react'

export const Route = createFileRoute('/terminal/$sessionId')({
  component: TerminalSessionPage,
})

function TerminalSessionPage() {
  const { sessionId } = useParams({ from: '/terminal/$sessionId' })
  const [copied, setCopied] = useState(false)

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
    <div className="h-screen flex flex-col bg-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700">
        <div className="flex items-center gap-4">
          <Link
            to="/terminal"
            className="text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-semibold text-white">
            Terminal Session
          </h1>
        </div>

        <button
          onClick={copyShareLink}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors text-sm"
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
        </button>
      </div>

      {/* Terminal */}
      <div className="flex-1 overflow-hidden">
        <TerminalWrapper sessionId={sessionId} autoCreate={false} />
      </div>
    </div>
  )
}
