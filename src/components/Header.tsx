import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Home, Menu, X, Terminal, Sparkles, List } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'
import AuthModal from './AuthModal'
import UserMenu from './UserMenu'
import { useAuth } from '#/contexts/AuthContext'

export default function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const { auth: user } = useAuth()

  return (
    <>
      <header className="p-4 flex items-center justify-between bg-slate-900/80 backdrop-blur-lg text-white shadow-xl border-b border-slate-700/50 sticky top-0 z-40">
        <div className="flex items-center">
          <Button
            onClick={() => setIsOpen(true)}
            variant="ghost"
            size="icon"
            className="hover:bg-slate-800 hover:text-lime-400"
            aria-label="Open menu"
          >
            <Menu size={24} />
          </Button>
          <Link to="/" className="ml-4 flex items-center gap-3 hover:opacity-80 transition-opacity group">
            <Terminal className="w-6 h-6 text-lime-400 group-hover:rotate-12 transition-transform" />
            <h1 className="text-2xl font-black bg-gradient-to-r from-lime-400 to-emerald-400 bg-clip-text text-transparent">
              Mojito
            </h1>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <UserMenu user={user} />
          ) : (
            <>
              <Button
                onClick={() => {
                  setAuthMode('signin')
                  setAuthModalOpen(true)
                }}
                variant="ghost"
                className="hover:bg-slate-800 hover:text-lime-400"
              >
                Sign In
              </Button>
              <Button
                onClick={() => {
                  setAuthMode('signup')
                  setAuthModalOpen(true)
                }}
                variant="gradient"
              >
                Sign Up
              </Button>
            </>
          )}
        </div>
      </header>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        mode={authMode}
        onModeChange={setAuthMode}
      />

      {/* Backdrop */}
      <div
        className={cn(
          'fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity duration-300',
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        onClick={() => setIsOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-80 bg-slate-950 text-white shadow-2xl z-50 transform transition-transform duration-300 ease-out flex flex-col border-r border-slate-700/50',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-700/50 bg-gradient-to-r from-slate-900 to-slate-950">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-lime-400" />
            Navigation
          </h2>
          <Button
            onClick={() => setIsOpen(false)}
            variant="ghost"
            size="icon"
            className="hover:bg-slate-800 hover:text-lime-400"
            aria-label="Close menu"
          >
            <X size={24} />
          </Button>
        </div>

        <nav className="flex-1 p-4 overflow-y-auto">
          <Link
            to="/"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition-all mb-2 group"
            activeProps={{
              className:
                'flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-lime-600 to-emerald-600 hover:from-lime-700 hover:to-emerald-700 transition-all mb-2 shadow-lg shadow-lime-500/30',
            }}
          >
            <Home size={20} className="group-hover:scale-110 transition-transform" />
            <span className="font-medium">Home</span>
          </Link>

          {user && (
            <Link
              to="/terminal"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition-all mb-2 group"
              activeProps={{
                className:
                  'flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-lime-600 to-emerald-600 hover:from-lime-700 hover:to-emerald-700 transition-all mb-2 shadow-lg shadow-lime-500/30',
              }}
            >
              <Terminal size={20} className="group-hover:scale-110 transition-transform" />
              <span className="font-medium">Create Terminal</span>
            </Link>
          )}

          {user && (
            <Link
              to="/sessions"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition-all mb-2 group"
              activeProps={{
                className:
                  'flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-lime-600 to-emerald-600 hover:from-lime-700 hover:to-emerald-700 transition-all mb-2 shadow-lg shadow-lime-500/30',
              }}
            >
              <List size={20} className="group-hover:scale-110 transition-transform" />
              <span className="font-medium">My Sessions</span>
            </Link>
          )}

          {/* Demo Links Start */}

          {/* Demo Links End */}
        </nav>

        <div className="p-4 border-t border-slate-700/50 bg-slate-900/50">
          <p className="text-xs text-gray-500 text-center">
            Mojito • Real-time Terminal Sharing
          </p>
        </div>
      </aside>
    </>
  )
}
