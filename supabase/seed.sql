-- Development seed: two demo Members and enough published content to exercise
-- the feed. Applied with `supabase db push --include-seed --remote=<database url>`.
--
-- Demo credentials (never reuse outside development):
--   maya@tiptalk.test / noah@tiptalk.test — password: tiptalk-demo
--
-- Everything here is idempotent so re-applying the seed is harmless.

-- GoTrue scans the token columns into strings, so they must be '' rather than
-- NULL; inserting a user without them makes password grants fail with
-- "Database error querying schema". The on-conflict arm repairs seeded rows
-- created before this was understood.
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  created_at, updated_at
)
values
  (
    'd0000000-0000-4000-8000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'maya@tiptalk.test',
    extensions.crypt('tiptalk-demo', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Maya Chen"}'::jsonb,
    '', '', '', '',
    now(),
    now()
  ),
  (
    'd0000000-0000-4000-8000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'noah@tiptalk.test',
    extensions.crypt('tiptalk-demo', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Noah Idris"}'::jsonb,
    '', '', '', '',
    now(),
    now()
  )
on conflict (id) do update
  set confirmation_token = excluded.confirmation_token,
      recovery_token = excluded.recovery_token,
      email_change_token_new = excluded.email_change_token_new,
      email_change = excluded.email_change;

insert into auth.identities (
  id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(),
  u.email,
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email),
  'email',
  now(),
  now(),
  now()
from auth.users u
where u.id in (
  'd0000000-0000-4000-8000-000000000001',
  'd0000000-0000-4000-8000-000000000002'
)
  and not exists (
    select 1 from auth.identities i
    where i.user_id = u.id and i.provider = 'email'
  );

insert into public.tips (id, author_id, category_id, kind, title, body, created_at)
values
  (
    'f0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000001',
    'cooking',
    'tip',
    'Freeze ginger before grating',
    'Frozen ginger grates into fine threads instead of stringy pulp, and it keeps for months.',
    now() - interval '3 days'
  ),
  (
    'f0000000-0000-4000-8000-000000000002',
    'd0000000-0000-4000-8000-000000000002',
    'home-diy',
    'tip',
    'Silence a door hinge with a pencil',
    'Rub the graphite tip over the hinge pin. It lubricates quietly and wipes off cleanly.',
    now() - interval '2 days'
  ),
  (
    'f0000000-0000-4000-8000-000000000003',
    'd0000000-0000-4000-8000-000000000001',
    'money',
    'tip',
    'Cancel one subscription on payday',
    'Pick a single recurring charge each month and decide whether it still earns its place.',
    now() - interval '1 day'
  ),
  (
    'f0000000-0000-4000-8000-000000000004',
    'd0000000-0000-4000-8000-000000000002',
    'cooking',
    'guide',
    'Make rice that never sticks',
    'Rinse, measure, and leave it alone. The three habits that fix most rice problems.',
    now() - interval '6 hours'
  ),
  (
    'f0000000-0000-4000-8000-000000000005',
    'd0000000-0000-4000-8000-000000000001',
    'technology',
    'guide',
    'Bring a sluggish phone back to life',
    'A ten-minute reset pass that clears the usual suspects without wiping your data.',
    now() - interval '2 hours'
  )
on conflict (id) do update set
  author_id = excluded.author_id,
  category_id = excluded.category_id,
  kind = excluded.kind,
  title = excluded.title,
  body = excluded.body;

insert into public.guide_steps (tip_id, position, body)
values
  (
    'f0000000-0000-4000-8000-000000000004',
    1,
    'Rinse the rice under cold water until the water runs clear.'
  ),
  (
    'f0000000-0000-4000-8000-000000000004',
    2,
    'Measure one and a half cups of water for every cup of rice.'
  ),
  (
    'f0000000-0000-4000-8000-000000000004',
    3,
    'Bring it to a boil, cover, then drop to the lowest heat for twelve minutes.'
  ),
  (
    'f0000000-0000-4000-8000-000000000005',
    1,
    'Remove apps you have not opened in the last three months.'
  ),
  (
    'f0000000-0000-4000-8000-000000000005',
    2,
    'Clear the browser cache and restart the phone.'
  ),
  (
    'f0000000-0000-4000-8000-000000000005',
    3,
    'Turn off background refresh for the five heaviest apps.'
  )
on conflict (tip_id, position) do update set body = excluded.body;

insert into public.tip_likes (tip_id, member_id)
values
  ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002'),
  ('f0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000002')
on conflict (tip_id, member_id) do nothing;

insert into public.bookmarks (tip_id, member_id)
values ('f0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000002')
on conflict (tip_id, member_id) do nothing;
