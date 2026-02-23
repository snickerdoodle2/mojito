import { useState } from 'react'
import { LogOut, User, Terminal } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { Button } from './ui/button'
import { signOut } from '../lib/auth'
import { cn } from '#/lib/utils'
import type { AuthUser } from '#/types/auth'

interface UserMenuProps {
  user: AuthUser
}

export default function UserMenu({ user }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false)

  const handleSignOut = async () => {
    try {
      await signOut()
      window.location.reload()
    } catch (err) {
      console.error('Failed to sign out:', err)
    }
  }

  const getInitials = () => {
    if (user.profile?.username) {
      return user.profile.username[0].toUpperCase()
    }
    return user.email[0].toUpperCase()
  }

  const getDisplayName = () => {
    return user.profile?.username || user.email.split('@')[0]
  }

  return (
    <div className="relative">
      {/* Avatar Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 hover:opacity-80 transition-opacity"
        aria-label="User menu"
      >
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold border-2 border-lime-400/50"
          style={{ backgroundColor: user.profile?.color || '#84cc16' }}
        >
          {getInitials()}
        </div>
        <span className="hidden sm:inline text-white font-medium">
          {getDisplayName()}
        </span>
      </button>

      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Dropdown Menu */}
      <div
        className={cn(
          'absolute right-0 top-full mt-2 w-64 bg-slate-900 border border-slate-700/50 rounded-lg shadow-xl z-50 transition-all duration-200 origin-top-right',
          isOpen
            ? 'opacity-100 scale-100'
            : 'opacity-0 scale-95 pointer-events-none'
        )}
      >
        <div className="p-4 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg border-2 border-lime-400/50"
              style={{ backgroundColor: user.profile?.color || '#84cc16' }}
            >
              {getInitials()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-white truncate">
                {user.profile?.username || 'User'}
              </p>
              <p className="text-sm text-gray-400 truncate">{user.email}</p>
            </div>
          </div>
        </div>

        <div className="p-2">
          <Link
            to="/terminal"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors text-gray-300 hover:text-white"
          >
            <Terminal size={18} />
            <span>Create Terminal</span>
          </Link>

          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors text-gray-300 hover:text-white"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  )
}
