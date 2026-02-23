import { useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { signIn, signUp } from '../lib/auth'
import { cn } from '#/lib/utils'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  mode: 'signin' | 'signup'
  onModeChange: (mode: 'signin' | 'signup') => void
}

export default function AuthModal({ isOpen, onClose, mode, onModeChange }: AuthModalProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      if (mode === 'signup') {
        const result = await signUp(email, password)

        // Check if email confirmation is required
        if (result.user && !result.session) {
          setError('Please check your email to confirm your account.')
          setIsLoading(false)
          return
        }

        // Auto-login successful
        window.location.reload()
      } else {
        await signIn(email, password)
        // Reload to get auth state
        window.location.reload()
      }
    } catch (err: any) {
      // Better error messages
      let errorMessage = err.message || 'An error occurred'

      if (errorMessage.includes('rate limit')) {
        errorMessage = 'Too many signup attempts. Please try again in a few minutes, or contact support to disable email confirmation.'
      } else if (errorMessage.includes('Invalid login credentials')) {
        errorMessage = 'Invalid email or password. Please try again.'
      } else if (errorMessage.includes('Email not confirmed')) {
        errorMessage = 'Please confirm your email address before signing in.'
      }

      setError(errorMessage)
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setEmail('')
    setPassword('')
    setError('')
    onClose()
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          'fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity duration-300',
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <Card className="w-full max-w-md border-slate-700/50 pointer-events-auto animate-fade-in">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{mode === 'signin' ? 'Sign In' : 'Sign Up'}</CardTitle>
              <Button
                onClick={handleClose}
                variant="ghost"
                size="icon"
                className="hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X size={20} />
              </Button>
            </div>
            <CardDescription>
              {mode === 'signin'
                ? 'Sign in to your account to create terminal sessions'
                : 'Create an account to start sharing terminals'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  minLength={6}
                />
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                variant="gradient"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
                  </>
                ) : (
                  mode === 'signin' ? 'Sign In' : 'Sign Up'
                )}
              </Button>

              <div className="text-center text-sm text-gray-400">
                {mode === 'signin' ? (
                  <>
                    Don't have an account?{' '}
                    <button
                      type="button"
                      onClick={() => onModeChange('signup')}
                      className="text-lime-400 hover:text-lime-300 font-medium"
                    >
                      Sign up
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => onModeChange('signin')}
                      className="text-lime-400 hover:text-lime-300 font-medium"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
