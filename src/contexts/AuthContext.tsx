import { createContext, useContext } from 'react'
import type { AuthUser } from '#/types/auth'

interface AuthContextValue {
  auth: AuthUser | null
  isAuthLoading: boolean
}

export const AuthContext = createContext<AuthContextValue>({
  auth: null,
  isAuthLoading: true,
})

export function useAuth() {
  return useContext(AuthContext)
}
