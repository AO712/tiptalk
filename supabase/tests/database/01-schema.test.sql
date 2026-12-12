-- Schema contract: tables, columns, keys, indexes, and the fixed categories.
begin;

select plan(33);

-- Tables -------------------------------------------------------------------
select has_table('public', 'profiles', 'profiles exists');
select has_table('public', 'categories', 'categories exists');
select has_table('public', 'tips', 'tips exists');
select has_table('public', 'guide_steps', 'guide_steps exists');
select has_table('public', 'tip_likes', 'tip_likes exists');
select has_table('public', 'bookmarks', 'bookmarks exists');

-- Profiles -----------------------------------------------------------------
select has_column('public', 'profiles', 'id', 'profiles.id');
select has_column('public', 'profiles', 'display_name', 'profiles.display_name');
select has_column('public', 'profiles', 'avatar_url', 'profiles.avatar_url');
select col_not_null('public', 'profiles', 'display_name', 'display_name is required');
select col_type_is('public', 'profiles', 'id', 'uuid', 'profiles.id is a uuid');
select col_is_pk('public', 'profiles', 'id', 'profiles are keyed by auth user id');
select fk_ok('public', 'profiles', 'id', 'auth', 'users', 'id');

-- Categories ---------------------------------------------------------------
select col_type_is('public', 'categories', 'id', 'text', 'categories are keyed by a text slug');
select col_not_null('public', 'categories', 'position', 'category position is required');

-- Tips ---------------------------------------------------------------------
select has_column('public', 'tips', 'kind', 'tips.kind');
select has_column('public', 'tips', 'body', 'tips.body');
select col_not_null('public', 'tips', 'author_id', 'a tip always has an author');
select col_not_null('public', 'tips', 'category_id', 'a tip always has a category');
select fk_ok('public', 'tips', 'author_id', 'public', 'profiles', 'id');
select fk_ok('public', 'tips', 'category_id', 'public', 'categories', 'id');

-- Steps, likes, bookmarks --------------------------------------------------
select fk_ok('public', 'guide_steps', 'tip_id', 'public', 'tips', 'id');
select col_is_pk(
  'public',
  'tip_likes',
  array['tip_id', 'member_id'],
  'a member likes a tip at most once'
);
select fk_ok('public', 'tip_likes', 'member_id', 'public', 'profiles', 'id');
select col_is_pk(
  'public',
  'bookmarks',
  array['tip_id', 'member_id'],
  'a member bookmarks a tip at most once'
);

-- Indexes for the documented read paths ------------------------------------
-- Phase 03 widened this one to carry the id tiebreaker (see
-- 20261212130000_phase03_drop_superseded_index.sql).
select has_index(
  'public',
  'tips',
  'tips_category_created_id_idx',
  'feed reads by category, newest first'
);
select has_index('public', 'tips', 'tips_author_idx', 'author content listing');
select has_index(
  'public',
  'guide_steps',
  'guide_steps_tip_position_key',
  'steps are read per guide in order (unique index)'
);
select has_index('public', 'tip_likes', 'tip_likes_member_idx', 'a member reads their likes');
select has_index(
  'public',
  'bookmarks',
  'bookmarks_member_created_idx',
  'a member reads their bookmarks newest first'
);

-- Fixed categories ---------------------------------------------------------
select is((select count(*)::int from public.categories), 8, 'exactly eight categories exist');

select results_eq(
  $$select id from public.categories order by position$$,
  $$values ('technology'), ('productivity'), ('cooking'), ('home-diy'),
            ('education'), ('money'), ('health-fitness'), ('everyday-life')$$,
  'categories are seeded in the documented order'
);

select is(
  (select count(*)::int from public.categories c where c.name is null or c.name = ''),
  0,
  'every category has a display name'
);

select * from finish();

rollback;
