-- Row Level Security. Visitors read published content; Members write only their
-- own rows. No policy is ever widened to unblock a feature.

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tips enable row level security;
alter table public.guide_steps enable row level security;
alter table public.tip_likes enable row level security;
alter table public.bookmarks enable row level security;

-- Categories: readable by everyone, writable by nobody through the API.
create policy categories_read
  on public.categories for select
  to anon, authenticated
  using (true);

-- Profiles: public identity, editable only by its owner.
create policy profiles_read
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Tips and Guides: published content is public, writes are author-only.
create policy tips_read
  on public.tips for select
  to anon, authenticated
  using (true);

create policy tips_insert_own
  on public.tips for insert
  to authenticated
  with check (author_id = auth.uid());

create policy tips_update_own
  on public.tips for update
  to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

create policy tips_delete_own
  on public.tips for delete
  to authenticated
  using (author_id = auth.uid());

-- Steps: readable with the guide, writable only through an owned guide.
create policy guide_steps_read
  on public.guide_steps for select
  to anon, authenticated
  using (true);

create policy guide_steps_insert_own
  on public.guide_steps for insert
  to authenticated
  with check (
    exists (
      select 1 from public.tips t
      where t.id = tip_id and t.author_id = auth.uid()
    )
  );

create policy guide_steps_update_own
  on public.guide_steps for update
  to authenticated
  using (
    exists (
      select 1 from public.tips t
      where t.id = tip_id and t.author_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.tips t
      where t.id = tip_id and t.author_id = auth.uid()
    )
  );

create policy guide_steps_delete_own
  on public.guide_steps for delete
  to authenticated
  using (
    exists (
      select 1 from public.tips t
      where t.id = tip_id and t.author_id = auth.uid()
    )
  );

-- Likes: a Member sees and manages their own reactions only.
create policy tip_likes_read_own
  on public.tip_likes for select
  to authenticated
  using (member_id = auth.uid());

create policy tip_likes_insert_own
  on public.tip_likes for insert
  to authenticated
  with check (member_id = auth.uid());

create policy tip_likes_delete_own
  on public.tip_likes for delete
  to authenticated
  using (member_id = auth.uid());

-- Bookmarks: private to the Member who saved them.
create policy bookmarks_read_own
  on public.bookmarks for select
  to authenticated
  using (member_id = auth.uid());

create policy bookmarks_insert_own
  on public.bookmarks for insert
  to authenticated
  with check (member_id = auth.uid());

create policy bookmarks_delete_own
  on public.bookmarks for delete
  to authenticated
  using (member_id = auth.uid());
