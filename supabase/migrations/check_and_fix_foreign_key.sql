-- Check and Fix Foreign Key Constraint
-- Date: 2026-02-23

-- ============================================================================
-- 1. Check if creator_id column exists and what constraints it has
-- ============================================================================

SELECT
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table,
    a.attname AS column_name,
    af.attname AS referenced_column
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
JOIN pg_attribute af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
WHERE conrelid = 'terminal_sessions'::regclass
AND contype = 'f'
AND a.attname = 'creator_id';

-- ============================================================================
-- 2. Drop any existing foreign key constraints on creator_id
-- ============================================================================

DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT conname
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
        WHERE conrelid = 'terminal_sessions'::regclass
        AND contype = 'f'
        AND a.attname = 'creator_id'
    ) LOOP
        EXECUTE 'ALTER TABLE terminal_sessions DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
    END LOOP;
END $$;

-- ============================================================================
-- 3. Verify auth.users exists and check if current user is in it
-- ============================================================================

-- This will show the authenticated user ID (run as authenticated user)
SELECT auth.uid() as current_user_id;

-- Check if auth.users table is accessible
SELECT COUNT(*) as user_count FROM auth.users;

-- ============================================================================
-- 4. Recreate the foreign key constraint correctly
-- ============================================================================

-- First, ensure creator_id column exists
ALTER TABLE terminal_sessions
ADD COLUMN IF NOT EXISTS creator_id UUID;

-- Add the foreign key constraint
-- Note: Using DEFERRABLE INITIALLY DEFERRED in case there are ordering issues
ALTER TABLE terminal_sessions
ADD CONSTRAINT terminal_sessions_creator_id_fkey
FOREIGN KEY (creator_id)
REFERENCES auth.users(id)
ON DELETE CASCADE
DEFERRABLE INITIALLY DEFERRED;

-- ============================================================================
-- 5. Verify the constraint was created
-- ============================================================================

SELECT
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table,
    a.attname AS column_name,
    af.attname AS referenced_column
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
JOIN pg_attribute af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
WHERE conrelid = 'terminal_sessions'::regclass
AND contype = 'f'
AND a.attname = 'creator_id';
