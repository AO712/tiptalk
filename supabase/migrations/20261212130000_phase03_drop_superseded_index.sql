-- Phase 03 replaced Phase 01's category feed index with a wider one.
--
-- Phase 01 shipped `tips_category_created_idx (category_id, created_at desc)`.
-- The Phase 03 keyset read needs the id tiebreaker, so
-- `tips_category_created_id_idx (category_id, created_at desc, id desc)` is a
-- strict superset: any query the old index could serve, the new one serves
-- too. Keeping both only pays write cost and adds a planner candidate that can
-- never win. Recorded as part of the Phase 01 amendment in
-- specs/01-data-model.md.

drop index if exists public.tips_category_created_idx;
