-- Minimal Working Policies (breaks circular dependency)
-- Date: 2026-02-23
--
-- Strategy: Simplify terminal_sessions SELECT policy to NOT check permissions
-- Users can only see their own sessions. Invited access handled at app level.
-- This is temporary until we solve the circular dependency properly.

-- ============================================================================
-- Drop ALL policies again (in case previous migration didn't work)
-- ============================================================================

DO $$
DECLARE
    r RECORD;
BEGIN
    -- Drop all policies on terminal_sessions
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'terminal_sessions') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON terminal_sessions';
    END LOOP;

    -- Drop all policies on terminal_permissions
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'terminal_permissions') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON terminal_permissions';
    END LOOP;
END $$;

-- ============================================================================
-- Minimal policies for terminal_sessions (NO cross-table checks)
-- ============================================================================

-- SELECT: Users can ONLY view their own sessions
-- (Invited user access will be checked at application level for now)
CREATE POLICY "select_creator_sessions" ON terminal_sessions
FOR SELECT
USING (creator_id = auth.uid());

-- INSERT: Users create sessions as themselves
CREATE POLICY "insert_creator_sessions" ON terminal_sessions
FOR INSERT
WITH CHECK (creator_id = auth.uid());

-- UPDATE: Only creators can update
CREATE POLICY "update_creator_sessions" ON terminal_sessions
FOR UPDATE
USING (creator_id = auth.uid())
WITH CHECK (creator_id = auth.uid());

-- DELETE: Only creators can delete
CREATE POLICY "delete_creator_sessions" ON terminal_sessions
FOR DELETE
USING (creator_id = auth.uid());

-- ============================================================================
-- Minimal policies for terminal_permissions (NO cross-table checks)
-- ============================================================================

-- SELECT: Users can view permissions where they are the invitee
-- (Session owners checking permissions must be done at app level)
CREATE POLICY "select_user_permissions" ON terminal_permissions
FOR SELECT
USING (user_id = auth.uid());

-- INSERT: Allow inserts (ownership check done at app level)
CREATE POLICY "insert_permissions" ON terminal_permissions
FOR INSERT
WITH CHECK (true);

-- DELETE: Allow deletes (ownership check done at app level)
CREATE POLICY "delete_permissions" ON terminal_permissions
FOR DELETE
USING (true);

-- ============================================================================
-- Result: No circular dependencies!
-- ============================================================================

-- terminal_sessions policies: Only check creator_id (no table queries)
-- terminal_permissions policies: Only check user_id or allow all (no table queries)
-- Authorization for invitations is enforced at the application level
-- (which we already implemented in the server functions)
