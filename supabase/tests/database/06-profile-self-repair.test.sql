-- Profile self-repair: a Member may create their own missing profile row,
-- with only the identity and display name columns, and never someone else's.
begin;

select plan(4);

select tests.create_member('33333333-3333-3333-3333-333333333333', 'Cora Member');
select tests.create_member('44444444-4444-4444-4444-444444444444', 'Dana Other');

-- Simulate the two rows going missing, as they would after a trigger failure.
delete from public.profiles
 where id in (
   '33333333-3333-3333-3333-333333333333',
   '44444444-4444-4444-4444-444444444444'
 );

select tests.claims('33333333-3333-3333-3333-333333333333');
set local role authenticated;

select lives_ok(
  $$insert into public.profiles (id, display_name)
    values ('33333333-3333-3333-3333-333333333333', 'Cora Repaired')$$,
  'member inserts their own missing profile'
);

select is(
  (select display_name from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  'Cora Repaired',
  'repaired profile carries the display name'
);

select throws_ok(
  $$insert into public.profiles (id, display_name)
    values ('44444444-4444-4444-4444-444444444444', 'Spoofed')$$,
  '42501',
  null,
  'member cannot create a profile for another member'
);

reset role;
delete from public.profiles where id = '33333333-3333-3333-3333-333333333333';
select tests.claims('33333333-3333-3333-3333-333333333333');
set local role authenticated;

select throws_ok(
  $$insert into public.profiles (id, display_name, created_at)
    values ('33333333-3333-3333-3333-333333333333', 'Cora', now())$$,
  '42501',
  null,
  'member cannot set profile timestamps on insert'
);

select * from finish();

rollback;
