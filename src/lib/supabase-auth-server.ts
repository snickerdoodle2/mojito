import { createClient } from '@supabase/supabase-js'

/**
 * Creates a Supabase client authenticated with a user's access token.
 * This allows server-side functions to act on behalf of the authenticated user,
 * respecting Row Level Security policies.
 */
export function getAuthenticatedSupabaseClient(accessToken: string) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase environment variables')
  }

  return createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  })
}

/**
 * Validates an access token and returns the user ID if valid.
 * Returns null if the token is invalid or expired.
 */
export async function validateAccessToken(
  accessToken: string
): Promise<string | null> {
  try {
    const supabase = getAuthenticatedSupabaseClient(accessToken)
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return null
    }

    return user.id
  } catch {
    return null
  }
}
