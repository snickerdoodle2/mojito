-- Down Migration: Rollback Session Invite System
-- Description: Removes session_invites table, helper functions, and reverts RLS policies
-- Date: 2026-02-23
--
-- IMPORTANT: This rollback script undoes the session_invites migration.
-- Run this if you need to remove the session_invites system.

-- ============================================================================
-- 1. Drop trigger on session_invites
-- ============================================================================

DROP TRIGGER IF EXISTS update_session_invites_updated_at ON session_invites;

-- ============================================================================
-- 2. Drop RLS policies on terminal_sessions (added by the migration)
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated users can create sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Creators can delete their sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Creators can update their sessions" ON terminal_sessions;
DROP POLICY IF EXISTS "Users can view accessible sessions" ON terminal_sessions;

-- ============================================================================
-- 3. Restore original "Allow all" policy on terminal_sessions
-- ============================================================================

CREATE POLICY "Allow all" ON terminal_sessions
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- 4. Drop the view
-- ============================================================================

DROP VIEW IF EXISTS user_profiles_with_email;

-- ============================================================================
-- 5. Drop helper functions
-- ============================================================================

DROP FUNCTION IF EXISTS get_user_id_by_email(TEXT);
DROP FUNCTION IF EXISTS get_user_session_role(UUID, UUID);
DROP FUNCTION IF EXISTS user_has_session_access(UUID, UUID);
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

-- ============================================================================
-- 6. Drop RLS policies on session_invites
-- ============================================================================

DROP POLICY IF EXISTS "Session owners can delete invites" ON session_invites;
DROP POLICY IF EXISTS "Session owners can create invites" ON session_invites;
DROP POLICY IF EXISTS "Users can view their invites" ON session_invites;

-- ============================================================================
-- 7. Drop indexes on session_invites
-- ============================================================================

DROP INDEX IF EXISTS idx_session_invites_lookup;
DROP INDEX IF EXISTS idx_session_invites_user_id;
DROP INDEX IF EXISTS idx_session_invites_session_id;

-- ============================================================================
-- 8. Drop session_invites table
-- ============================================================================

DROP TABLE IF EXISTS session_invites;

-- ============================================================================
-- Rollback complete
-- ============================================================================

-- Note: This rollback assumes that:
-- 1. The session_invites table was created by the up migration
-- 2. No other migrations depend on these objects
-- 3. You're okay with losing any data in session_invites table
--
-- After running this, the database will be in the state it was
-- before the session_invites migration was applied.
