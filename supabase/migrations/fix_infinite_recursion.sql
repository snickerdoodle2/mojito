-- Fix: Infinite Recursion in terminal_sessions RLS Policies
-- Date: 2026-02-23
--
-- Problem: The SELECT policy calls user_has_session_access() which queries
-- terminal_sessions, causing infinite recursion.
--
-- Solution: Inline the permission check directly in the policy instead of
-- using a function that queries the same table.

-- ============================================================================
-- Drop problematic policies
-- ============================================================================

DROP POLICY IF EXISTS "Users can view their own sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Users can view permitted sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Users can view accessible sessions" ON terminal_sessions;

-- ============================================================================
-- Create simplified policy without function recursion
-- ============================================================================

-- Combined policy: Users can view sessions they created OR were invited to
CREATE POLICY "Users can view their sessions or invited sessions"
ON terminal_sessions FOR SELECT
USING (
  creator_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM terminal_permissions
    WHERE terminal_permissions.session_id = terminal_sessions.id
    AND terminal_permissions.user_id = auth.uid()
  )
);

-- Note: The INSERT, UPDATE, DELETE policies don't have this issue
-- because they don't call functions that query terminal_sessions.
-- They remain unchanged:
--
-- - "Users can create their own sessions" (INSERT)
-- - "Creators can update their sessions" (UPDATE)
-- - "Creators can delete their sessions" (DELETE)
-- - "Authenticated users can create sessions" (INSERT - if exists)
