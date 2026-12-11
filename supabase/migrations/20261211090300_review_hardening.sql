-- Review follow-up (2026-12-11). Tightens ownership boundaries without
-- loosening any policy.

-- Steps belong to Guides. The original policies checked only that the caller
-- owned the parent tip, so a tip (kind = 'tip') could carry steps.
drop policy guide_steps_insert_own on public.guide_steps;
drop policy guide_steps_update_own on public.guide_steps;

create policy guide_steps_insert_own
  on public.guide_steps for insert
  to authenticated
  with check (
    exists (
      select 1 from public.tips t
      where t.id = tip_id
        and t.author_id = auth.uid()
        and t.kind = 'guide'
    )
  );

create policy guide_steps_update_own
  on public.guide_steps for update
  to authenticated
  using (
    exists (
      select 1 from public.tips t
      where t.id = tip_id
        and t.author_id = auth.uid()
        and t.kind = 'guide'
    )
  )
  with check (
    exists (
      select 1 from public.tips t
      where t.id = tip_id
        and t.author_id = auth.uid()
        and t.kind = 'guide'
    )
  );

-- Profiles: owners may edit the editable columns only. Without column-level
-- grants a Member could rewrite created_at/updated_at through the API.
revoke update on public.profiles from authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- Trigger-only function: never callable through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
