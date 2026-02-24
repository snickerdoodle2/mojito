import { useState, useEffect } from 'react'
import { UserPlus, X, Loader2, Users } from 'lucide-react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './ui/card'
import { Badge } from './ui/badge'
import {
  inviteUserToTerminal,
  revokeTerminalAccess,
  listTerminalPermissions,
} from '../server/terminal-sessions'
import type { TerminalPermission } from '../types/terminal'

interface TerminalInvitationsProps {
  sessionId: string
  userId: string
  accessToken: string
}

export function TerminalInvitations({
  sessionId,
  userId,
  accessToken,
}: TerminalInvitationsProps) {
  const [username, setUsername] = useState('')
  const [isInviting, setIsInviting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [permissions, setPermissions] = useState<TerminalPermission[]>([])
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Load permissions
  const loadPermissions = async () => {
    try {
      const data = await listTerminalPermissions({
        sessionId,
        userId,
        accessToken,
      })
      setPermissions(data)
    } catch (err) {
      console.error('Failed to load permissions:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadPermissions()
  }, [sessionId, userId, accessToken])

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim()) return

    setIsInviting(true)
    setError(null)
    setSuccessMessage(null)

    try {
      await inviteUserToTerminal({
        data: {
          sessionId,
          invitedUsername: username.trim(),
          userId,
          accessToken,
        },
      })

      setSuccessMessage(`Successfully invited @${username}`)
      setUsername('')
      await loadPermissions()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to invite user'
      )
    } finally {
      setIsInviting(false)
    }
  }

  const handleRevoke = async (revokeUserId: string) => {
    try {
      await revokeTerminalAccess({
        data: {
          sessionId,
          revokeUserId,
          userId,
          accessToken,
        },
      })

      setSuccessMessage('Access revoked successfully')
      await loadPermissions()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to revoke access'
      )
    }
  }

  return (
    <Card className="border-slate-700/50 bg-slate-900/50 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Users className="w-5 h-5 text-lime-400" />
          Invite Users
        </CardTitle>
        <CardDescription>
          Grant read-only access to other users by username or email. They can
          view terminal output but cannot send commands.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Error/Success Messages */}
        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}
        {successMessage && (
          <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30 text-green-400 text-sm">
            {successMessage}
          </div>
        )}

        {/* Invite Form */}
        <form onSubmit={handleInvite} className="flex gap-2">
          <Input
            type="text"
            placeholder="Username or email"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={isInviting}
            className="flex-1 bg-slate-800 border-slate-700 focus:border-lime-500"
          />
          <Button
            type="submit"
            disabled={isInviting || !username.trim()}
            variant="gradient"
            size="default"
          >
            {isInviting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            {isInviting ? 'Inviting...' : 'Invite'}
          </Button>
        </form>

        {/* Permissions List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 text-lime-400 animate-spin" />
          </div>
        ) : permissions.length > 0 ? (
          <div className="space-y-2">
            <div className="text-sm font-medium text-gray-400">
              Invited Users ({permissions.length})
            </div>
            {permissions.map((permission) => (
              <div
                key={permission.id}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 border border-slate-700/50"
              >
                <div className="flex items-center gap-3">
                  {permission.user_profiles?.avatar_url ? (
                    <img
                      src={permission.user_profiles.avatar_url}
                      alt={permission.user_profiles.username}
                      className="w-8 h-8 rounded-full"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-lime-500/20 to-emerald-500/20 flex items-center justify-center">
                      <span className="text-lime-400 font-medium text-sm">
                        {permission.user_profiles?.username?.[0]?.toUpperCase() ||
                          '?'}
                      </span>
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-medium text-white">
                      @{permission.user_profiles?.username || 'Unknown'}
                    </div>
                    <Badge variant="info" className="text-xs">
                      Read-Only
                    </Badge>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRevoke(permission.user_id)}
                  className="hover:bg-red-500/20 hover:text-red-400"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500 text-sm">
            No users invited yet
          </div>
        )}
      </CardContent>
    </Card>
  )
}
