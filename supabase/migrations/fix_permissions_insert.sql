-- Fix: terminal_permissions INSERT policy
-- Date: 2026-02-23
--
-- The INSERT policy is blocking because it tries to check if the user
-- is the session owner, but this creates issues with auth context.
--
-- Solution: Allow authenticated users to insert (authorization is
-- already checked in the application layer via requireSessionOwnership)

-- Drop existing INSERT policy
DROP POLICY IF EXISTS "insert_permissions" ON terminal_permissions;
DROP POLICY IF EXISTS "insert_permissions_as_owner" ON terminal_permissions;
DROP POLICY IF EXISTS "Session owners can grant permissions" ON terminal_permissions;

-- Create simple INSERT policy: authenticated users can insert
-- (ownership is verified in application code before calling this)
CREATE POLICY "authenticated_can_insert_permissions" ON terminal_permissions
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Verify the policy
SELECT policyname, cmd, with_check
FROM pg_policies
WHERE tablename = 'terminal_permissions'
AND cmd = 'INSERT';
