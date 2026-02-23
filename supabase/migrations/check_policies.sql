-- Check all existing policies
SELECT
  schemaname,
  tablename,
  policyname,
  cmd as operation,
  qual as using_expression,
  with_check as with_check_expression
FROM pg_policies
WHERE tablename IN ('terminal_sessions', 'terminal_permissions')
ORDER BY tablename, policyname;
