-- Phase 07 RLS audit: the structure behind docs/rls-audit.md must stay true as
-- tables are added. Run with `npm run test:db` against the hosted project.
begin;

select plan(15);

-- 1. Every table in the public schema has Row Level Security turned on.
select is(
  (
    select count(*)::int
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relkind = 'r'
       and not c.relrowsecurity
  ),
  0,
  'every public table has row level security enabled'
);

-- 2. Every table in the public schema has at least one policy, so RLS can
--    never be enabled with an empty policy set (which silently denies all).
select is(
  (
    select count(*)::int
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relkind = 'r'
       and not exists (
         select 1 from pg_policies p
          where p.schemaname = 'public' and p.tablename = c.relname
       )
  ),
  0,
  'every public table has at least one policy'
);

-- 3. The policy inventory is pinned: a new policy or a dropped one must be
--    reflected in the audit document.
select is(
  (select count(*)::int from pg_policies where schemaname = 'public'),
  18,
  'the public schema has the audited 18 policies'
);

select is(
  (
    select count(*)::int from pg_policies
     where schemaname = 'public' and tablename = 'tips'
  ),
  4,
  'tips has the audited four policies'
);

select is(
  (
    select count(*)::int from pg_policies
     where schemaname = 'public' and tablename = 'guide_steps'
  ),
  4,
  'guide_steps has the audited four policies'
);

select is(
  (
    select count(*)::int from pg_policies
     where schemaname = 'public' and tablename = 'profiles'
  ),
  3,
  'profiles has the audited three policies'
);

select is(
  (
    select count(*)::int from pg_policies
     where schemaname = 'public' and tablename = 'tip_likes'
  ),
  3,
  'tip_likes has the audited three policies'
);

select is(
  (
    select count(*)::int from pg_policies
     where schemaname = 'public' and tablename = 'bookmarks'
  ),
  3,
  'bookmarks has the audited three policies'
);

select is(
  (
    select count(*)::int from pg_policies
     where schemaname = 'public' and tablename = 'categories'
  ),
  1,
  'categories has only its read policy'
);

-- 4. Anonymous visitors hold no write policy anywhere: every INSERT, UPDATE,
--    DELETE, or ALL policy is scoped to authenticated members only.
select is(
  (
    select count(*)::int
      from pg_policies
     where schemaname = 'public'
       and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
       and (roles @> array['anon']::name[] or roles @> array['public']::name[])
  ),
  0,
  'no write policy is granted to anon or public'
);

-- 5. Read-only tables stay read-only (no accidental write policy).
select is(
  (
    select count(*)::int
      from pg_policies
     where schemaname = 'public'
       and tablename in ('categories')
       and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
  ),
  0,
  'categories accepts no writes from the client roles'
);

-- 6. The public like counts stay a view, never a table that could be written.
select is(
  (
    select c.relkind::text
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'tip_like_counts'
  ),
  'v',
  'tip_like_counts is a view'
);

-- 7. Profiles expose only the columns the app reads; the grant is the second
--    half of the privacy boundary alongside RLS.
select ok(
  (
    select bool_and(
             has_column_privilege('anon', 'public.profiles', column_name, 'SELECT')
           )
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'profiles'
       and column_name in ('id', 'display_name', 'avatar_url', 'created_at')
  ),
  'visitors can read the public profile columns'
);

select is(
  has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE'),
  true,
  'members may update their display name'
);

select is(
  has_column_privilege('authenticated', 'public.profiles', 'created_at', 'UPDATE'),
  false,
  'members may not rewrite the profile join date'
);

select * from finish();

rollback;
