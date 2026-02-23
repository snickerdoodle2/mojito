-- Fix: creator_id should reference auth.users, not user_profiles
-- Date: 2026-02-23
--
-- Problem: The foreign key points to user_profiles.id instead of auth.users.id
-- This fails because users exist in auth.users immediately after signup,
-- but user_profiles might not have their record yet.

-- ============================================================================
-- 1. Drop the incorrect foreign key constraint
-- ============================================================================

ALTER TABLE terminal_sessions
DROP CONSTRAINT IF EXISTS terminal_sessions_creator_id_fkey;

-- ============================================================================
-- 2. Add the correct foreign key constraint pointing to auth.users
-- ============================================================================

ALTER TABLE terminal_sessions
ADD CONSTRAINT terminal_sessions_creator_id_fkey
FOREIGN KEY (creator_id)
REFERENCES auth.users(id)
ON DELETE CASCADE;

-- ============================================================================
-- 3. Verify the fix
-- ============================================================================

SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'terminal_sessions'
AND tc.constraint_type = 'FOREIGN KEY'
AND kcu.column_name = 'creator_id';

-- Should now show: foreign_table_name = auth.users ✓
