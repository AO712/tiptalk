-- Phase 04 authoring: publish, edit, and replace Guide Steps under RLS.
-- Reordering is a delete-then-insert of positions 1..n, so the immediate
-- unique (tip_id, position) constraint is satisfied at every statement.
begin;

select plan(12);

select tests.create_member('55555555-5555-4555-8555-555555555555', 'Ada Author');
select tests.create_member('66666666-6666-4666-8666-666666666666', 'Bo Reader');

select tests.claims('55555555-5555-4555-8555-555555555555');
set local role authenticated;

select lives_ok(
  $$insert into public.tips (id, author_id, category_id, kind, title, body)
    values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd',
            '55555555-5555-4555-8555-555555555555',
            'cooking', 'guide', 'Make rice', 'Rinse, measure, and leave it alone.')$$,
  'author publishes a Guide'
);

select lives_ok(
  $$insert into public.guide_steps (tip_id, position, body)
    values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 1, 'Rinse the rice'),
           ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 2, 'Cover with water')$$,
  'author adds two ordered Steps'
);

select is(
  (select string_agg(body, ' | ' order by position)
     from public.guide_steps
    where tip_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'Rinse the rice | Cover with water',
  'Steps read back in position order'
);

update public.tips
   set title = 'Perfect rice',
       category_id = 'everyday-life'
 where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

select is(
  (select title from public.tips where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'Perfect rice',
  'author edits the title'
);

select is(
  (select category_id from public.tips where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'everyday-life',
  'author changes the Category after publishing'
);

select lives_ok(
  $$delete from public.guide_steps
     where tip_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'$$,
  'author clears Steps before a reorder'
);

select lives_ok(
  $$insert into public.guide_steps (tip_id, position, body)
    values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 1, 'Cover with water'),
           ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 2, 'Rinse the rice')$$,
  'author writes the reordered Steps at positions 1 and 2'
);

select is(
  (select string_agg(body, ' | ' order by position)
     from public.guide_steps
    where tip_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'Cover with water | Rinse the rice',
  'the new Step order persists'
);

reset role;
select tests.claims('66666666-6666-4666-8666-666666666666');
set local role authenticated;

select is_empty(
  $$update public.tips
       set title = 'stolen'
     where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
    returning id$$,
  'another Member cannot edit the Guide'
);

select is_empty(
  $$delete from public.guide_steps
     where tip_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
    returning id$$,
  'another Member cannot replace the Steps'
);

reset role;
select tests.claims('55555555-5555-4555-8555-555555555555');
set local role authenticated;

select lives_ok(
  $$delete from public.tips
     where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'$$,
  'author deletes their own Guide'
);

select is(
  (select count(*)::int
     from public.guide_steps
    where tip_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  0,
  'deleting the Guide cascades its Steps'
);

select * from finish();

rollback;
