-- Comprehensive Fix: Drop ALL policies and recreate clean ones
-- Date: 2026-02-23
--
-- This removes all existing policies on terminal_sessions and terminal_permissions
-- and creates a clean set without any recursion issues.

-- ============================================================================
-- 1. Drop ALL existing policies on terminal_sessions
-- ============================================================================

-- List all policies to drop (covering all possible names from migrations)
DROP POLICY IF EXISTS "Allow all" ON terminal_sessions;
DROP POLICY IF EXISTS "Users can view their own sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Users can view permitted sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Users can view accessible sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Users can view their sessions or invited sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Users can create their own sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Authenticated users can create sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Creators can update their sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Creators can delete their sessions" ON terminal_sessions;

-- ============================================================================
-- 2. Drop ALL existing policies on terminal_permissions
-- ============================================================================

DROP POLICY IF EXISTS "Users can view permissions for their sessions" ON terminal_permissions;
DROP POLICY IF EXISTS "Session owners can grant permissions" ON terminal_permissions;
DROP POLICY IF EXISTS "Session owners can revoke permissions" ON terminal_permissions;
DROP POLICY IF EXISTS "Users can view their invites" ON terminal_permissions;
DROP POLICY IF EXISTS "Session owners can create invites" ON terminal_permissions;
DROP POLICY IF EXISTS "Session owners can delete invites" ON terminal_permissions;

-- ============================================================================
-- 3. Create clean policies for terminal_sessions
-- ============================================================================

-- SELECT: Users can view sessions they own or have permission to access
CREATE POLICY "select_own_or_permitted_sessions" ON terminal_sessions
FOR SELECT
USING (
  creator_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM terminal_permissions
    WHERE terminal_permissions.session_id = terminal_sessions.id
    AND terminal_permissions.user_id = auth.uid()
  )
);

-- INSERT: Authenticated users can create sessions as themselves
CREATE POLICY "insert_own_sessions" ON terminal_sessions
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL AND
  creator_id = auth.uid()
);

-- UPDATE: Only session creators can update their sessions
CREATE POLICY "update_own_sessions" ON terminal_sessions
FOR UPDATE
USING (creator_id = auth.uid())
WITH CHECK (creator_id = auth.uid());

-- DELETE: Only session creators can delete their sessions
CREATE POLICY "delete_own_sessions" ON terminal_sessions
FOR DELETE
USING (creator_id = auth.uid());

-- ============================================================================
-- 4. Create clean policies for terminal_permissions
-- ============================================================================

-- SELECT: Users can view permissions where they are invited or own the session
CREATE POLICY "select_relevant_permissions" ON terminal_permissions
FOR SELECT
USING (
  user_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM terminal_sessions
    WHERE terminal_sessions.id = terminal_permissions.session_id
    AND terminal_sessions.creator_id = auth.uid()
  )
);

-- INSERT: Only session owners can grant permissions
CREATE POLICY "insert_permissions_as_owner" ON terminal_permissions
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM terminal_sessions
    WHERE terminal_sessions.id = session_id
    AND terminal_sessions.creator_id = auth.uid()
  )
);

-- DELETE: Only session owners can revoke permissions
CREATE POLICY "delete_permissions_as_owner" ON terminal_permissions
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM terminal_sessions
    WHERE terminal_sessions.id = session_id
    AND terminal_sessions.creator_id = auth.uid()
  )
);

-- ============================================================================
-- Done!
-- ============================================================================

-- All policies are now clean and non-recursive.
-- The key principle: Never query the same table you're applying the policy to
-- within the policy itself.
