export interface UserProfile {
  id: string
  username: string
  avatar_url: string | null
  color: string // hex color for cursor
  created_at: string
  updated_at: string
}

export interface AuthUser {
  id: string
  email: string
  profile: UserProfile | null
}

export interface AuthState {
  user: AuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
}
