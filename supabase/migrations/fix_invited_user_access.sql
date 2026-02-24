-- Fix: Allow invited users to view sessions they're invited to
-- Date: 2026-02-24
--
-- Problem: The minimal_working_policies migration removed the policy that allows
-- invited users to view sessions they have permissions for. This breaks the
-- invitation system because invited users can't see the session record.
--
-- Solution: Add a policy that allows users to view sessions where they have
-- a permission entry. This doesn't create a circular dependency because:
-- - terminal_sessions checks terminal_permissions.user_id = auth.uid()
-- - terminal_permissions only checks user_id = auth.uid() (no circular reference)

-- Add policy to allow invited users to view sessions they're invited to
CREATE POLICY "select_invited_sessions" ON terminal_sessions
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM terminal_permissions
    WHERE terminal_permissions.session_id = terminal_sessions.id
    AND terminal_permissions.user_id = auth.uid()
  )
);

-- Verify the new policies
SELECT
  tablename,
  policyname,
  cmd as operation,
  qual as using_expression
FROM pg_policies
WHERE tablename = 'terminal_sessions'
AND cmd = 'SELECT'
ORDER BY policyname;
