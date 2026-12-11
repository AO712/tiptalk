-- Member rules: write your own rows, never another member's.
begin;

select plan(23);

select tests.create_member('11111111-1111-1111-1111-111111111111', 'Ada Member');
select tests.create_member('22222222-2222-2222-2222-222222222222', 'Bo Rival');

-- Acting as Ada ------------------------------------------------------------
select tests.claims('11111111-1111-1111-1111-111111111111');
set local role authenticated;

select lives_ok(
  $$insert into public.tips (id, author_id, category_id, kind, title, body)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            '11111111-1111-1111-1111-111111111111',
            'cooking', 'tip', 'Rice trick', 'Rinse twice.')$$,
  'member publishes a tip'
);

select lives_ok(
  $$insert into public.tips (id, author_id, category_id, kind, title, body)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
            '11111111-1111-1111-1111-111111111111',
            'technology', 'guide', 'Fix the wifi', 'Start here.')$$,
  'member publishes a guide'
);

select throws_ok(
  $$insert into public.tips (author_id, category_id, kind, title, body)
    values ('22222222-2222-2222-2222-222222222222', 'money', 'tip', 'Spoof', 'Not mine')$$,
  '42501',
  null,
  'member cannot publish as another member'
);

update public.tips set title = 'Rice trick v2'
 where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

select is(
  (select title from public.tips where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'Rice trick v2',
  'member updates their own tip'
);

select throws_ok(
  $$update public.tips
       set author_id = '22222222-2222-2222-2222-222222222222'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  '42501',
  null,
  'member cannot transfer ownership of their tip'
);

select lives_ok(
  $$insert into public.guide_steps (tip_id, position, body)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1, 'Plug it in.')$$,
  'member adds a step to their own guide'
);

select throws_ok(
  $$insert into public.guide_steps (tip_id, position, body)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'Not a guide.')$$,
  '42501',
  null,
  'member cannot add steps to a tip'
);

select lives_ok(
  $$insert into public.tip_likes (tip_id, member_id)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            '11111111-1111-1111-1111-111111111111')$$,
  'member likes a tip'
);

select throws_ok(
  $$insert into public.tip_likes (tip_id, member_id)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            '11111111-1111-1111-1111-111111111111')$$,
  '23505',
  null,
  'a duplicate like is rejected'
);

select throws_ok(
  $$insert into public.tip_likes (tip_id, member_id)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            '22222222-2222-2222-2222-222222222222')$$,
  '42501',
  null,
  'member cannot like on behalf of another member'
);

select lives_ok(
  $$insert into public.bookmarks (tip_id, member_id)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            '11111111-1111-1111-1111-111111111111')$$,
  'member bookmarks a tip'
);

select is((select count(*)::int from public.tip_likes), 1, 'member reads their own likes only');

select is((select count(*)::int from public.bookmarks), 1, 'member reads their own bookmarks only');

update public.profiles set display_name = 'Ada M.'
 where id = '11111111-1111-1111-1111-111111111111';

select is(
  (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Ada M.',
  'member updates their own profile'
);

select throws_ok(
  $$update public.profiles set created_at = now()
     where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  null,
  'member cannot rewrite their profile created_at'
);

select throws_ok(
  $$update public.profiles set updated_at = now()
     where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  null,
  'member cannot rewrite their profile updated_at'
);

-- Acting as Bo -------------------------------------------------------------
reset role;
select tests.claims('22222222-2222-2222-2222-222222222222');
set local role authenticated;

select is_empty(
  $$update public.tips set title = 'stolen'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
    returning id$$,
  'member cannot update another member''s tip'
);

select is_empty(
  $$delete from public.tips
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
    returning id$$,
  'member cannot delete another member''s tip'
);

select throws_ok(
  $$insert into public.guide_steps (tip_id, position, body)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 2, 'Injected.')$$,
  '42501',
  null,
  'member cannot add steps to another member''s guide'
);

select is_empty(
  $$update public.guide_steps set body = 'stolen'
     where tip_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    returning id$$,
  'member cannot update another member''s step'
);

select is_empty(
  $$delete from public.guide_steps
     where tip_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    returning id$$,
  'member cannot delete another member''s step'
);

select is((select count(*)::int from public.tip_likes), 0, 'another member''s likes are invisible');

select is_empty(
  $$update public.profiles set display_name = 'hacked'
     where id = '11111111-1111-1111-1111-111111111111'
    returning id$$,
  'member cannot update another member''s profile'
);

select * from finish();

rollback;
