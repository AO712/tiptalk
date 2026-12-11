-- Constraint and cascade behaviour, exercised as the table owner with RLS bypassed.
begin;

select plan(10);

select tests.create_member('33333333-3333-3333-3333-333333333333', 'Cara Cascade');

insert into public.tips (id, author_id, category_id, kind, title, body, created_at)
values
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '33333333-3333-3333-3333-333333333333',
    'home-diy',
    'tip',
    'Squeaky hinge',
    'Oil the hinge pin.',
    now() - interval '1 day'
  ),
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    '33333333-3333-3333-3333-333333333333',
    'education',
    'guide',
    'Learn two knots',
    'Start here.',
    now()
  );

insert into public.guide_steps (tip_id, position, body)
values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 1, 'First knot.'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 2, 'Second knot.');

insert into public.tip_likes (tip_id, member_id)
values ('dddddddd-dddd-dddd-dddd-dddddddddddd', '33333333-3333-3333-3333-333333333333');

insert into public.bookmarks (tip_id, member_id)
values ('dddddddd-dddd-dddd-dddd-dddddddddddd', '33333333-3333-3333-3333-333333333333');

select throws_ok(
  $$insert into public.tips (author_id, category_id, kind, title, body)
    values ('33333333-3333-3333-3333-333333333333', 'money', 'recipe', 'Bad', 'Bad')$$,
  '23514',
  null,
  'kind is limited to tip and guide'
);

select throws_ok(
  $$insert into public.guide_steps (tip_id, position, body)
    values ('dddddddd-dddd-dddd-dddd-dddddddddddd', 1, 'Duplicate position')$$,
  '23505',
  null,
  'step positions are unique within a guide'
);

select throws_ok(
  $$insert into public.tip_likes (tip_id, member_id)
    values ('dddddddd-dddd-dddd-dddd-dddddddddddd',
            '33333333-3333-3333-3333-333333333333')$$,
  '23505',
  null,
  'a member cannot like the same tip twice'
);

select throws_ok(
  $$insert into public.bookmarks (tip_id, member_id)
    values ('dddddddd-dddd-dddd-dddd-dddddddddddd',
            '33333333-3333-3333-3333-333333333333')$$,
  '23505',
  null,
  'a member cannot bookmark the same tip twice'
);

update public.tips
   set title = 'Squeaky hinge fix'
 where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

select ok(
  (select updated_at > created_at from public.tips
    where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  'editing a tip moves updated_at past created_at'
);

delete from public.tips where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

select is(
  (select count(*)::int from public.guide_steps
    where tip_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  0,
  'deleting a guide removes its steps'
);

select is(
  (select count(*)::int from public.tip_likes
    where tip_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  0,
  'deleting a guide removes its likes'
);

select is(
  (select count(*)::int from public.bookmarks
    where tip_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  0,
  'deleting a guide removes its bookmarks'
);

delete from auth.users where id = '33333333-3333-3333-3333-333333333333';

select is(
  (select count(*)::int from public.profiles
    where id = '33333333-3333-3333-3333-333333333333'),
  0,
  'deleting a member removes their profile'
);

select is(
  (select count(*)::int from public.tips
    where author_id = '33333333-3333-3333-3333-333333333333'),
  0,
  'deleting a member removes their tips'
);

select * from finish();

rollback;
