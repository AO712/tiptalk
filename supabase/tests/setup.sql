-- Shared helpers for the pgTAP suites.
-- Executed once by scripts/db-test.mjs before the test files run.
-- Lives in the `tests` schema so it is unmistakably not part of the app API.

create schema if not exists tests;

-- Creates an auth user the way GoTrue does on sign-up, which fires the
-- profile-creation trigger. Returns the id so a test can use it as a member.
create or replace function tests.create_member(p_id uuid, p_display_name text)
returns uuid
language plpgsql
as $$
begin
  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    created_at,
    updated_at
  )
  values (
    p_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    lower(regexp_replace(p_display_name, '[^a-zA-Z0-9]+', '.', 'g')) || '@example.test',
    extensions.crypt('test-password', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('display_name', p_display_name),
    '', '', '', '',
    now(),
    now()
  )
  on conflict (id) do nothing;

  return p_id;
end;
$$;

-- Sets the JWT claims Supabase policies read, without changing the role.
-- Always call this before `set local role authenticated`.
create or replace function tests.claims(p_id uuid)
returns void
language sql
as $$
  select set_config(
    'request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated')::text,
    true
  );
$$;

-- Helpers are server-side only. Client roles must not see or call them.
revoke all on schema tests from public, anon, authenticated;
revoke all on all functions in schema tests from public, anon, authenticated;
