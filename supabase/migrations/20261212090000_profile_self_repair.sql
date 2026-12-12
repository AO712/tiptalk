-- Profile self-repair.
--
-- The auth.users trigger creates a profile on sign-up, but a Member can still
-- reach the app without one (a trigger failure, a data repair, or a future
-- auth provider). Onboarding repairs that with a one-row insert. RLS pins the
-- row to the caller, and the column grant admits only the identity and the
-- display name — never timestamps.

create policy profiles_insert_own
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

grant insert (id, display_name) on public.profiles to authenticated;
