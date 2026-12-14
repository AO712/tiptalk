# RLS audit — 2026-12-15

Executed against the hosted project with `npm run test:db` (9 files) and
`node scripts/rls-audit.mjs`. The two tables below are generated verbatim by
that script — re-run it after any migration, then commit the result. The
Result list and the pass/fail table are maintained by hand in the same commit;
`supabase/tests/database/09-rls-audit.test.sql` fails if a table loses RLS, has
no policy, or a write policy reaches `anon`.

## Result

- Every public table has RLS **on**.
- Every public table has at least one policy.
- 18 policies in total, matching the audit test.
- No `INSERT`, `UPDATE`, `DELETE`, or `ALL` policy is granted to `anon` or
  `public`.
- `categories` accepts no client writes.
- `tip_like_counts` is a view, not a writable table.
- Members can update `display_name`; they cannot rewrite `created_at`.

### Tables

| Table | RLS | Policies |
| --- | --- | --- |
| `bookmarks` | on | 3 |
| `categories` | on | 1 |
| `guide_steps` | on | 4 |
| `profiles` | on | 3 |
| `tip_likes` | on | 3 |
| `tips` | on | 4 |

### Policies

| Table | Policy | Command | Roles | USING | WITH CHECK |
| --- | --- | --- | --- | --- | --- |
| `bookmarks` | `bookmarks_delete_own` | DELETE | {authenticated} | `(member_id = auth.uid())` | — |
| `bookmarks` | `bookmarks_insert_own` | INSERT | {authenticated} | — | `(member_id = auth.uid())` |
| `bookmarks` | `bookmarks_read_own` | SELECT | {authenticated} | `(member_id = auth.uid())` | — |
| `categories` | `categories_read` | SELECT | {anon,authenticated} | `true` | — |
| `guide_steps` | `guide_steps_delete_own` | DELETE | {authenticated} | `(EXISTS ( SELECT 1 FROM tips t WHERE ((t.id = guide_steps.tip_id) AND (t.author_id = auth.uid()))))` | — |
| `guide_steps` | `guide_steps_insert_own` | INSERT | {authenticated} | — | `(EXISTS ( SELECT 1 FROM tips t WHERE ((t.id = guide_steps.tip_id) AND (t.author_id = auth.uid()) AND (t.kind = 'guide'::text))))` |
| `guide_steps` | `guide_steps_read` | SELECT | {anon,authenticated} | `true` | — |
| `guide_steps` | `guide_steps_update_own` | UPDATE | {authenticated} | `(EXISTS ( SELECT 1 FROM tips t WHERE ((t.id = guide_steps.tip_id) AND (t.author_id = auth.uid()) AND (t.kind = 'guide'::text))))` | `(EXISTS ( SELECT 1 FROM tips t WHERE ((t.id = guide_steps.tip_id) AND (t.author_id = auth.uid()) AND (t.kind = 'guide'::text))))` |
| `profiles` | `profiles_insert_own` | INSERT | {authenticated} | — | `(id = auth.uid())` |
| `profiles` | `profiles_read` | SELECT | {anon,authenticated} | `true` | — |
| `profiles` | `profiles_update_own` | UPDATE | {authenticated} | `(id = auth.uid())` | `(id = auth.uid())` |
| `tip_likes` | `tip_likes_delete_own` | DELETE | {authenticated} | `(member_id = auth.uid())` | — |
| `tip_likes` | `tip_likes_insert_own` | INSERT | {authenticated} | — | `(member_id = auth.uid())` |
| `tip_likes` | `tip_likes_read_own` | SELECT | {authenticated} | `(member_id = auth.uid())` | — |
| `tips` | `tips_delete_own` | DELETE | {authenticated} | `(author_id = auth.uid())` | — |
| `tips` | `tips_insert_own` | INSERT | {authenticated} | — | `(author_id = auth.uid())` |
| `tips` | `tips_read` | SELECT | {anon,authenticated} | `true` | — |
| `tips` | `tips_update_own` | UPDATE | {authenticated} | `(author_id = auth.uid())` | `(author_id = auth.uid())` |

## Pass/fail per policy test

| Concern | Test file | Result |
| --- | --- | --- |
| RLS enabled on every table, a policy on every table, inventory pinned, no anon writes, read-only categories, counts view, column grants | `09-rls-audit.test.sql` | 15/15 pass |
| Visitor reads published content and writes nothing | `02-visitor.test.sql` | 11/11 pass |
| Member reads/writes only their own rows; cross-member writes rejected | `03-member.test.sql` | pass |
| Constraints and cascades | `04-constraints-cascade.test.sql` | pass |
| Profile creation trigger and self-repair | `05-profile-trigger.test.sql`, `06-profile-self-repair.test.sql` | pass |
| Public counts view exposes only `tip_id`/`likes`; individual likes hidden | `07-like-counts.test.sql` | 9/9 pass |
| Authoring under RLS: publish, edit, replace Steps, cross-member rejection, cascade | `08-authoring.test.sql` | pass |
| Schema and seed integrity | `01-schema.test.sql` | pass |

Full run: **9 files · 125 assertions · 0 failures.**

## Dashboard items (not reachable from SQL)

These need the Supabase dashboard or project owner; each is a release gate in
`docs/release.md`.

- **Backups:** Database → Backups — confirm daily backups are enabled and note
  the retention window for the plan.
- **Keys:** Project Settings → API — confirm the publishable/anon key is the
  only key in the client, and rotate the database password once (carried from
  Phase 02; leaked 2026-12-12).
- **Email templates:** Authentication → Email Templates — set the confirmation
  and recovery copy and the `Site URL` / redirect allow-list to the app scheme.
  This also closes Phase 02 AC1/AC5 once SMTP is configured.
- **Rate limits:** Authentication → Rate Limits — review email sends, sign-ins,
  and token refreshes for the launch size.
- **SMTP:** Authentication → SMTP — configure a sender and verify one live
  confirmation and one live recovery message.
