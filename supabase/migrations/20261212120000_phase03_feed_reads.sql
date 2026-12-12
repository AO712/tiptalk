-- Phase 03 read paths.
--
-- 1. `tip_like_counts` exposes only (tip_id, count). `tip_likes` stays private
--    to each Member under RLS; the view runs as its owner so the aggregate is
--    readable by Visitors, and it selects no member identifiers. This is the
--    roadmap's "security definer view" — do not loosen the likes policy.
--
-- 2. Newest-first cursor pagination needs an (created_at, id) ordering; the
--    category feed needs the same tiebreaker after category_id. Recorded as
--    an amendment to specs/01-data-model.md rather than ad-hoc client sorting.

create index if not exists tips_created_id_idx
  on public.tips (created_at desc, id desc);

create index if not exists tips_category_created_id_idx
  on public.tips (category_id, created_at desc, id desc);

create or replace view public.tip_like_counts
with (security_invoker = false)
as
select
  tip_id,
  count(*)::int as likes
from public.tip_likes
group by tip_id;

comment on view public.tip_like_counts is
  'Read-only public like counts. Exposes no member identifiers; tip_likes stays RLS-private. Phase 04 (drafts) must join public.tips with the published predicate so the view never counts a non-public row.';

grant select on public.tip_like_counts to anon, authenticated;
