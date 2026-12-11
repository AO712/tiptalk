-- Profile creation trigger on auth.users insert.
begin;

select plan(8);

insert into auth.users (id, aud, role, email, raw_user_meta_data, created_at, updated_at)
values (
  'e1111111-1111-1111-1111-111111111111',
  'authenticated',
  'authenticated',
  'eve@example.test',
  '{"display_name":"Eve Example"}'::jsonb,
  now(),
  now()
);

select is(
  (select display_name from public.profiles where id = 'e1111111-1111-1111-1111-111111111111'),
  'Eve Example',
  'the trigger copies display_name from sign-up metadata'
);

insert into auth.users (id, aud, role, email, created_at, updated_at)
values (
  'e2222222-2222-2222-2222-222222222222',
  'authenticated',
  'authenticated',
  'frank@example.test',
  now(),
  now()
);

select is(
  (select display_name from public.profiles where id = 'e2222222-2222-2222-2222-222222222222'),
  'frank',
  'the trigger falls back to the email local part'
);

insert into auth.users (id, aud, role, email, raw_user_meta_data, created_at, updated_at)
values (
  'e3333333-3333-3333-3333-333333333333',
  'authenticated',
  'authenticated',
  'grace@example.test',
  '{"display_name":"   "}'::jsonb,
  now(),
  now()
);

select is(
  (select display_name from public.profiles where id = 'e3333333-3333-3333-3333-333333333333'),
  'grace',
  'blank metadata falls back to the email local part'
);

insert into auth.users (id, aud, role, created_at, updated_at)
values (
  'e4444444-4444-4444-4444-444444444444',
  'authenticated',
  'authenticated',
  now(),
  now()
);

select is(
  (select display_name from public.profiles where id = 'e4444444-4444-4444-4444-444444444444'),
  'Member',
  'missing email and metadata falls back to Member'
);

select is(
  (select count(*)::int from public.profiles
    where id in ('e1111111-1111-1111-1111-111111111111',
                 'e2222222-2222-2222-2222-222222222222')),
  2,
  'every new auth user gets exactly one profile'
);

select throws_ok(
  $$insert into public.profiles (id, display_name)
    values ('99999999-9999-9999-9999-999999999999', 'Ghost')$$,
  '23503',
  null,
  'a profile cannot exist without an auth user'
);

delete from auth.users where id = 'e1111111-1111-1111-1111-111111111111';

select is(
  (select count(*)::int from public.profiles where id = 'e1111111-1111-1111-1111-111111111111'),
  0,
  'deleting the auth user removes the profile'
);

select is(
  (select count(*)::int from public.profiles where id = 'e2222222-2222-2222-2222-222222222222'),
  1,
  'other profiles are untouched'
);

select * from finish();

rollback;
