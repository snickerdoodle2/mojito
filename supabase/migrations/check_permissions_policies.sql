-- Check policies on terminal_permissions
SELECT
  schemaname,
  tablename,
  policyname,
  cmd as operation,
  qual as using_expression,
  with_check as with_check_expression
FROM pg_policies
WHERE tablename = 'terminal_permissions'
ORDER BY policyname;
