-- Phase 03 read paths: public like counts stay count-only, and feed pagination
-- has the indexes it needs. Run with `npm run test:db`.
begin;

select plan(9);

select tests.create_member('33333333-3333-4333-8333-333333333333', 'Ada Counter');
select tests.create_member('44444444-4444-4444-8444-444444444444', 'Bo Counter');

insert into public.tips (id, author_id, category_id, kind, title, body)
values (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  '33333333-3333-4333-8333-333333333333',
  'technology',
  'tip',
  'Count me',
  'A tip with two likes.'
);

insert into public.tip_likes (tip_id, member_id)
values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '33333333-3333-4333-8333-333333333333'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '44444444-4444-4444-8444-444444444444');

select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select is(
  (select likes from public.tip_like_counts
    where tip_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  2,
  'visitor reads a public like count without reading member rows'
);

select is(
  (select count(*)::int from public.tip_like_counts
    where tip_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  1,
  'the counts view returns one row per tip'
);

select throws_ok(
  $$select * from public.tip_likes$$,
  '42501',
  null,
  'visitor still cannot read individual likes'
);

select throws_ok(
  $$insert into public.tip_like_counts (tip_id, likes)
    values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 99)$$,
  '55000',
  null,
  'the counts view is read-only for visitors'
);

select is(
  (select count(*)::int
     from information_schema.columns
    where table_schema = 'public'
      and table_name = 'tip_like_counts'
      and column_name in ('tip_id', 'likes')),
  2,
  'the view exposes the tip id and the count'
);

select is(
  (select count(*)::int
     from information_schema.columns
    where table_schema = 'public'
      and table_name = 'tip_like_counts'),
  2,
  'no member identifiers leak through the view'
);

reset role;

-- Pin the column order and direction, not just the index name: `has_index`
-- would pass for an index that cannot serve the keyset read at all.
select ok(
  pg_get_indexdef('public.tips_created_id_idx'::regclass) ~ '\(created_at DESC, id DESC\)$',
  'newest-first pagination index orders created_at DESC, id DESC'
);

select ok(
  pg_get_indexdef('public.tips_category_created_id_idx'::regclass)
    ~ '\(category_id, created_at DESC, id DESC\)$',
  'category pagination index orders category_id, created_at DESC, id DESC'
);

select is(
  (select count(*)::int
     from pg_indexes
    where schemaname = 'public'
      and tablename = 'tips'
      and indexname = 'tips_category_created_idx'),
  0,
  'the superseded category index is gone'
);

select * from finish();

rollback;
