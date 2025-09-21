/*
  # Grant permissions to anon role

  1. Schema Access
    - Grant USAGE on public schema to anon role
  
  2. Table Permissions
    - Grant SELECT on profiles table to anon role
    - Grant SELECT on posts table to anon role  
    - Grant SELECT on comments table to anon role
    - Grant SELECT on votes table to anon role

  This allows unauthenticated users to view public data while RLS policies control access.
*/

-- Grant usage on public schema to anon role
GRANT USAGE ON SCHEMA public TO anon;

-- Grant select permissions on all tables to anon role
GRANT SELECT ON profiles TO anon;
GRANT SELECT ON posts TO anon;
GRANT SELECT ON comments TO anon;
GRANT SELECT ON votes TO anon;