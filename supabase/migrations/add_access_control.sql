-- Migration: Add Terminal Session Access Control
-- Description: Adds creator_id, terminal_permissions table, and secure RLS policies
-- Date: 2026-02-23
--
-- This migration implements:
-- - Session ownership tracking (creator_id)
-- - User invitation system (terminal_permissions)
-- - Row Level Security for access control
-- - Read-only access for invited users

-- 1. Add creator_id column to terminal_sessions
ALTER TABLE terminal_sessions
ADD COLUMN IF NOT EXISTS creator_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_terminal_sessions_creator
ON terminal_sessions(creator_id);

-- 2. Create terminal_permissions table for invitations
CREATE TABLE IF NOT EXISTS terminal_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES terminal_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  granted_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  permission_type TEXT NOT NULL DEFAULT 'read',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_terminal_permissions_session ON terminal_permissions(session_id);
CREATE INDEX IF NOT EXISTS idx_terminal_permissions_user ON terminal_permissions(user_id);

ALTER TABLE terminal_permissions ENABLE ROW LEVEL SECURITY;

-- 3. Replace insecure "Allow all" policy with secure policies
DROP POLICY IF EXISTS "Allow all" ON terminal_sessions;

-- Owners can view their own sessions
CREATE POLICY "Users can view their own sessions"
ON terminal_sessions FOR SELECT
USING (auth.uid() = creator_id);

-- Users can view sessions they're invited to
CREATE POLICY "Users can view permitted sessions"
ON terminal_sessions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM terminal_permissions
    WHERE terminal_permissions.session_id = terminal_sessions.id
    AND terminal_permissions.user_id = auth.uid()
  )
);

-- Users create sessions as themselves
CREATE POLICY "Users can create their own sessions"
ON terminal_sessions FOR INSERT
WITH CHECK (auth.uid() = creator_id);

-- Only owners can update/delete
CREATE POLICY "Creators can update their sessions"
ON terminal_sessions FOR UPDATE
USING (auth.uid() = creator_id)
WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can delete their sessions"
ON terminal_sessions FOR DELETE
USING (auth.uid() = creator_id);

-- Permissions table policies
CREATE POLICY "Users can view permissions for their sessions"
ON terminal_permissions FOR SELECT
USING (
  auth.uid() = user_id OR
  auth.uid() IN (SELECT creator_id FROM terminal_sessions WHERE id = session_id)
);

CREATE POLICY "Session owners can grant permissions"
ON terminal_permissions FOR INSERT
WITH CHECK (
  auth.uid() IN (SELECT creator_id FROM terminal_sessions WHERE id = session_id)
);

CREATE POLICY "Session owners can revoke permissions"
ON terminal_permissions FOR DELETE
USING (
  auth.uid() IN (SELECT creator_id FROM terminal_sessions WHERE id = session_id)
);

-- ============================================================================
-- Helper Functions and Views
-- ============================================================================

-- Function to check if a user has access to a session
CREATE OR REPLACE FUNCTION user_has_session_access(
  p_session_id UUID,
  p_user_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if user is the creator
  IF EXISTS (
    SELECT 1 FROM terminal_sessions
    WHERE id = p_session_id
    AND creator_id = p_user_id
  ) THEN
    RETURN TRUE;
  END IF;

  -- Check if user has a permission entry
  IF EXISTS (
    SELECT 1 FROM terminal_permissions
    WHERE session_id = p_session_id
    AND user_id = p_user_id
  ) THEN
    RETURN TRUE;
  END IF;

  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user's access level for a session
CREATE OR REPLACE FUNCTION get_user_session_access(
  p_session_id UUID,
  p_user_id UUID
)
RETURNS TEXT AS $$
DECLARE
  v_permission_type TEXT;
BEGIN
  -- Check if user is the creator (owner)
  IF EXISTS (
    SELECT 1 FROM terminal_sessions
    WHERE id = p_session_id
    AND creator_id = p_user_id
  ) THEN
    RETURN 'owner';
  END IF;

  -- Check user's permission type
  SELECT permission_type INTO v_permission_type
  FROM terminal_permissions
  WHERE session_id = p_session_id
  AND user_id = p_user_id;

  RETURN v_permission_type; -- Returns NULL if no permission found, or 'read'
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user ID by email from auth.users
CREATE OR REPLACE FUNCTION get_user_id_by_email(
  p_email TEXT
)
RETURNS UUID AS $$
DECLARE
  v_user_id UUID;
BEGIN
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = p_email;

  RETURN v_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a view that combines user_profiles with auth.users email
-- This allows us to safely query user profile information including email
CREATE OR REPLACE VIEW user_profiles_with_email AS
SELECT
  p.id,
  p.username,
  p.avatar_url,
  p.color,
  p.created_at,
  p.updated_at,
  u.email,
  COALESCE(p.username, SPLIT_PART(u.email, '@', 1)) as display_name
FROM user_profiles p
INNER JOIN auth.users u ON p.id = u.id;

-- Grant access to authenticated users
GRANT SELECT ON user_profiles_with_email TO authenticated;

-- ============================================================================
-- Triggers
-- ============================================================================

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for terminal_permissions
CREATE TRIGGER update_terminal_permissions_updated_at
  BEFORE UPDATE ON terminal_permissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger for terminal_sessions (if not already exists)
DROP TRIGGER IF EXISTS update_terminal_sessions_updated_at ON terminal_sessions;
CREATE TRIGGER update_terminal_sessions_updated_at
  BEFORE UPDATE ON terminal_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
