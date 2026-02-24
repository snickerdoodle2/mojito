-- Fix: terminal_permissions INSERT - Version 2
-- Date: 2026-02-23
--
-- Completely remove the role restriction

-- Drop all INSERT policies on terminal_permissions
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT policyname
        FROM pg_policies
        WHERE tablename = 'terminal_permissions'
        AND cmd = 'INSERT'
    ) LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON terminal_permissions';
    END LOOP;
END $$;

-- Create completely permissive INSERT policy
CREATE POLICY "allow_all_inserts_permissions" ON terminal_permissions
FOR INSERT
WITH CHECK (true);

-- Show what we created
SELECT
    tablename,
    policyname,
    cmd,
    qual as using_clause,
    with_check
FROM pg_policies
WHERE tablename = 'terminal_permissions'
AND cmd = 'INSERT';

-- Also check if RLS is enabled
SELECT
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename = 'terminal_permissions';
