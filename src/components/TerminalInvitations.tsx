import { useState, useEffect } from 'react'
import { UserPlus, X, Loader2, Users, AlertTriangle, Pencil } from 'lucide-react'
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
  updateTerminalPermission,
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
  const [permissionType, setPermissionType] = useState<'read' | 'write'>('read')
  const [isInviting, setIsInviting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [permissions, setPermissions] = useState<TerminalPermission[]>([])
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null)

  // Load permissions
  const loadPermissions = async () => {
    try {
      const data = await listTerminalPermissions({
        data: { sessionId, userId, accessToken },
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
          permissionType,
        },
      })

      setSuccessMessage(`Successfully invited @${username}`)
      setUsername('')
      setPermissionType('read')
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

  const handleChangePermission = async (
    targetUserId: string,
    newType: 'read' | 'write'
  ) => {
    setUpdatingUserId(targetUserId)
    setError(null)
    setSuccessMessage(null)

    try {
      await updateTerminalPermission({
        data: {
          sessionId,
          targetUserId,
          permissionType: newType,
          userId,
          accessToken,
        },
      })

      setSuccessMessage(
        `Permission updated to ${newType === 'write' ? 'Write' : 'Read-Only'}`
      )
      await loadPermissions()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update permission'
      )
    } finally {
      setUpdatingUserId(null)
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
          Invite users by username or email. Choose their access level below.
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
        <form onSubmit={handleInvite} className="space-y-3">
          <div className="flex gap-2">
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
          </div>

          {/* Permission type selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-400 whitespace-nowrap">
              Access level:
            </label>
            <select
              value={permissionType}
              onChange={(e) =>
                setPermissionType(e.target.value as 'read' | 'write')
              }
              disabled={isInviting}
              className="flex-1 rounded-md bg-slate-800 border border-slate-700 text-sm text-white px-2 py-1.5 focus:outline-none focus:border-lime-500 disabled:opacity-50"
            >
              <option value="read">Read-Only</option>
              <option value="write">Write</option>
            </select>
          </div>

          {/* Write access warning */}
          {permissionType === 'write' && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Write access allows the invited user to execute commands in your
                terminal. Only grant this to users you fully trust.
              </span>
            </div>
          )}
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
                <div className="flex items-center gap-3 min-w-0">
                  {permission.user_profiles?.avatar_url ? (
                    <img
                      src={permission.user_profiles.avatar_url}
                      alt={permission.user_profiles.username}
                      className="w-8 h-8 rounded-full shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-lime-500/20 to-emerald-500/20 flex items-center justify-center shrink-0">
                      <span className="text-lime-400 font-medium text-sm">
                        {permission.user_profiles?.username.charAt(0).toUpperCase() ||
                          '?'}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">
                      @{permission.user_profiles?.username || 'Unknown'}
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      {updatingUserId === permission.user_id ? (
                        <Loader2 className="w-3 h-3 animate-spin text-gray-400" />
                      ) : (
                        <>
                          <Pencil className="w-3 h-3 text-gray-500 shrink-0" />
                          <select
                            value={permission.permission_type}
                            onChange={(e) =>
                              handleChangePermission(
                                permission.user_id,
                                e.target.value as 'read' | 'write'
                              )
                            }
                            className="rounded bg-slate-700 border border-slate-600 text-xs text-gray-300 px-1 py-0.5 focus:outline-none focus:border-lime-500"
                          >
                            <option value="read">Read-Only</option>
                            <option value="write">Write</option>
                          </select>
                          {permission.permission_type === 'write' && (
                            <Badge variant="destructive" className="text-xs">
                              Write
                            </Badge>
                          )}
                          {permission.permission_type === 'read' && (
                            <Badge variant="info" className="text-xs">
                              Read
                            </Badge>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRevoke(permission.user_id)}
                  className="hover:bg-red-500/20 hover:text-red-400 shrink-0"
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
