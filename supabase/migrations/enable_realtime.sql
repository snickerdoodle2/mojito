-- Enable Realtime for Terminal Sessions and Permissions
-- Date: 2026-02-24
--
-- This migration enables Supabase Realtime (postgres_changes) for:
-- - terminal_sessions table
-- - terminal_permissions table
--
-- This allows clients to subscribe to INSERT, UPDATE, DELETE events
-- and receive real-time updates when sessions or permissions change.

-- ============================================================================
-- 1. Enable Replica Identity
-- ============================================================================
-- This is required for UPDATE and DELETE events to include old values
-- FULL means the entire row is included in the replication log

ALTER TABLE terminal_sessions REPLICA IDENTITY FULL;
ALTER TABLE terminal_permissions REPLICA IDENTITY FULL;

-- ============================================================================
-- 2. Add tables to supabase_realtime publication
-- ============================================================================
-- The supabase_realtime publication is used by Supabase's Realtime server
-- to broadcast postgres changes to subscribed clients

-- Remove tables if they're already in the publication (idempotent)
ALTER PUBLICATION supabase_realtime DROP TABLE IF EXISTS terminal_sessions;
ALTER PUBLICATION supabase_realtime DROP TABLE IF EXISTS terminal_permissions;

-- Add tables to the publication
ALTER PUBLICATION supabase_realtime ADD TABLE terminal_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE terminal_permissions;

-- ============================================================================
-- Verification
-- ============================================================================
-- Check which tables are in the realtime publication
SELECT schemaname, tablename
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
AND tablename IN ('terminal_sessions', 'terminal_permissions');
