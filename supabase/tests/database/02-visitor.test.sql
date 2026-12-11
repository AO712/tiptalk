-- Visitor (anon) rules: read published content, write nothing.
begin;

select plan(11);

-- Fixtures, written as the table owner before switching roles.
select tests.create_member('11111111-1111-1111-1111-111111111111', 'Ada Visitor');

insert into public.tips (id, author_id, category_id, kind, title, body)
values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    'technology',
    'tip',
    'Unstick a drawer',
    'Rub a candle along the runners.'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '11111111-1111-1111-1111-111111111111',
    'cooking',
    'guide',
    'Perfect rice',
    'Rinse first, then measure.'
  );

insert into public.guide_steps (tip_id, position, body)
values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1, 'Rinse the rice twice.'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 2, 'Use one and a half times the water.');

insert into public.tip_likes (tip_id, member_id)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111');

insert into public.bookmarks (tip_id, member_id)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111');

select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select is((select count(*)::int from public.categories), 8, 'visitor reads every category');

select is(
  (select count(*)::int from public.tips
    where author_id = '11111111-1111-1111-1111-111111111111'),
  2,
  'visitor reads tips and guides'
);

select is(
  (select count(*)::int from public.guide_steps
    where tip_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  2,
  'visitor reads guide steps'
);

select is(
  (select display_name from public.profiles
    where id = '11111111-1111-1111-1111-111111111111'),
  'Ada Visitor',
  'visitor reads author profiles'
);

select throws_ok(
  $$select * from public.tip_likes$$,
  '42501',
  null,
  'visitor cannot read likes'
);

select throws_ok(
  $$select * from public.bookmarks$$,
  '42501',
  null,
  'visitor cannot read bookmarks'
);

select throws_ok(
  $$insert into public.tips (author_id, category_id, kind, title, body)
    values ('11111111-1111-1111-1111-111111111111', 'technology', 'tip', 'Nope', 'Nope')$$,
  '42501',
  null,
  'visitor cannot insert a tip'
);

select throws_ok(
  $$update public.tips set title = 'hacked' returning id$$,
  '42501',
  null,
  'visitor cannot update a tip'
);

select throws_ok(
  $$delete from public.tips returning id$$,
  '42501',
  null,
  'visitor cannot delete a tip'
);

select throws_ok(
  $$insert into public.categories (id, name, position) values ('nope', 'Nope', 99)$$,
  '42501',
  null,
  'visitor cannot write categories'
);

select throws_ok(
  $$insert into public.guide_steps (tip_id, position, body)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 9, 'Nope')$$,
  '42501',
  null,
  'visitor cannot write guide steps'
);

select * from finish();

rollback;
