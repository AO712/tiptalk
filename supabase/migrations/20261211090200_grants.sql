-- Explicit table privileges. RLS decides which rows a role may touch; these
-- grants decide which operations are reachable at all. Written out rather than
-- relying on Supabase's default privileges, which do not cover every project.
--
--   anon          → read published content only
--   authenticated → read published content, write own rows (RLS enforces "own")
--   nobody        → category writes, profile inserts, cross-member writes

grant select on public.categories, public.tips, public.guide_steps, public.profiles
  to anon, authenticated;

grant insert, update, delete on public.tips to authenticated;
grant insert, update, delete on public.guide_steps to authenticated;
grant select, insert, delete on public.tip_likes to authenticated;
grant select, insert, delete on public.bookmarks to authenticated;
grant update on public.profiles to authenticated;
