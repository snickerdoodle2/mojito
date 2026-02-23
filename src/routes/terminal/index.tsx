import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Terminal, ArrowRight } from 'lucide-react'
import { createTerminalSession } from '../../server/terminal-sessions'

export const Route = createFileRoute('/terminal/')({
  component: TerminalIndexPage,
})

function TerminalIndexPage() {
  const navigate = useNavigate()
  const [isCreating, setIsCreating] = useState(false)

  const handleCreateSession = async () => {
    setIsCreating(true)

    try {
      const session = await createTerminalSession({
        cols: 80,
        rows: 24,
      })

      navigate({ to: `/terminal/${session.id}` })
    } catch (error) {
      console.error('Failed to create session:', error)
      alert('Failed to create terminal session. Please try again.')
      setIsCreating(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Terminal className="w-12 h-12 text-cyan-400" />
          <h1 className="text-4xl font-bold text-white">Shared Terminal</h1>
        </div>

        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-8 mb-8">
          <h2 className="text-2xl font-semibold text-white mb-4">
            Create a New Terminal Session
          </h2>
          <p className="text-gray-400 mb-6">
            Start a new terminal session that can be shared with others in
            real-time. All participants will see the same output and can send
            commands.
          </p>

          <button
            onClick={handleCreateSession}
            disabled={isCreating}
            className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors shadow-lg shadow-cyan-500/50 flex items-center gap-2"
          >
            {isCreating ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Creating Session...
              </>
            ) : (
              <>
                Create Terminal Session
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-white mb-4">Features</h3>
          <ul className="space-y-2 text-gray-400">
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 mt-1">✓</span>
              <span>Real-time terminal output synchronization</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 mt-1">✓</span>
              <span>Multiple viewers can watch the same session</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 mt-1">✓</span>
              <span>All connected clients can send commands</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 mt-1">✓</span>
              <span>Session history buffered for late joiners</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 mt-1">✓</span>
              <span>Powered by Supabase Realtime Channels</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
