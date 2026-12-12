# State

Last updated: 2026-12-12 · Branch: main (Phase 03 work is **uncommitted**)

## Current state

- **Phases 00–03 are complete.** Phase 02 was closed 2026-12-12 with two acceptance criteria accepted as open external blockers (see below). Phase 03 passed its review panel and mechanical gate on 2026-12-12.
  - Phase 00: Expo SDK 58 foundation, NativeWind, lint/typecheck/CI, web export — `e60558d`, review `6ee87f7`.
  - Phase 01: schema, RLS, grants, seed, generated types, 89 pgTAP assertions — `c8d97f5`, `49b8500`, `4230e7d`.
  - Phase 02: `feat` `a534fe2`, GoTrue seed fix `41b4f02`, docs `67fac0c`, handoff `1ded626`, review fixes `a75651e`, close `7fe5840`.
  - Phase 03: uncommitted (source, tests, two migrations, docs).
- New packages: `@tanstack/react-query` 5.108, `lucide-react-native` 1.91, `date-fns` 4.4, `react-native-svg` 15.16 (SDK-matched).
- Expo **58.1.3**, Expo Router **58.1.0**, React Native **0.88.2**, React **19.3.0**.

## What Phase 03 shipped

- **Data layer:** typed API functions + TanStack Query hooks. `fetchFeedPage` uses newest-first `created_at desc, id desc` ordering, page size 20, and a keyset cursor (never an offset). `fetchTipDetail` returns a Tip or a Guide with Steps in position order.
- **Feed:** Home tab with cards (title, 160-char word-boundary excerpt, Category, author, relative time, like count), All + 8 Category filter, pull-to-refresh, infinite scroll, layout-stable skeleton, empty, error, and offline/stale states with a "showing tips from …" timestamp. Sign-in/out in the header; no read gate.
- **Detail:** `app/tip/[id].tsx` renders a Tip's body or a Guide's intro + Steps; Back falls back to Home on a cold deep link. Like and Save prompt Visitors to sign in (mutations land in Phase 05).
- **Routing:** `app/(tabs)/` Home + Saved placeholder; root `app/index.tsx` removed; profile repair moved to `useProfileRepair` in the tabs layout.
- **Database:** `20261212120000_phase03_feed_reads.sql` adds `tip_like_counts` (security-definer view exposing only `(tip_id, likes)`) and the two keyset indexes; `20261212130000_phase03_drop_superseded_index.sql` drops Phase 01's superseded category index. Both applied to hosted; types regenerated.
- **Review fixes:** profile-read failures no longer bounce a Member into onboarding (`memberFailed`), the stale banner shows a timestamp and covers next-page errors, cached detail survives a failed refetch, filter changes reset scroll, Category read failures offer Retry, singular "1 like", duplicate index removed, dead theme tokens removed.
- **Docs:** `docs/phase-3-summary.md`, `docs/supabase.md`, `specs/01-data-model.md`, `specs/03-browsing.md`, `CLAUDE.md`, `ROADMAP.md`.

## Gates at head

- `npm test` → **15 suites · 95 tests**.
- `npm run test:db` → **7 files · 98 assertions**.
- `format:check`, `lint`, `typecheck`, `expo export --platform web` → pass.
- Live Expo web smoke: feed, filter, detail (Tip + Guide), Saved tab, visitor header, Like→sign-in, and back-without-refetch. No native device run.
- App tests still log two "overlapping act()" warnings from the React Query cache test; the suite passes and exits cleanly.

## In flight

- Uncommitted Phase 03 working tree (source, tests, migrations, docs, `package.json`/lock).
- Untracked `docs/dump.md` must stay untracked.
- No dev server or Metro process should be left running.

## Next steps

1. **Commit Phase 03** in small phase-scoped commits, then `/ps-close`.
2. **Close AC1/AC5 from Phase 02:** configure SMTP in Supabase, add `emailRedirectTo` to sign-up, then verify one live sign-up and one reset.
3. **Rotate the hosted DB password.** It was printed in a 2026-12-12 session transcript (PowerShell echoed CLI argv); update `.env.supabase.local` afterwards and pass the URL without echoing.
4. **Phase 04 — Authoring tips & guides:** the next product phase.

## Blockers / open issues

- **Email delivery:** hosted project returns `429 over_email_send_rate_limit`; Phase 02 AC1 and AC5 stay open until SMTP is configured and one live message of each kind is verified.
- **Security:** rotate the database password (leaked into terminal transcripts on 2026-12-12, absent from git).
- No Docker: `supabase db reset` / `supabase test db --remote` cannot run; use `npm run test:db`. See ADR 0003.
- No Android SDK or iOS simulator; device checks are Expo Go / web only.
- Supabase CLI 2.109.0 uses `--db-url=`; `--remote=` is rejected.
- Demo accounts (`maya@tiptalk.test`, `noah@tiptalk.test`, password `tiptalk-demo`) are live and must be removed/rotated in Phase 07.
- `guide_steps` position uniqueness is immediate; Phase 04 reordering must renumber or defer the constraint.
- Phase 04 must join `public.tips` with the published predicate inside `tip_like_counts`, and extend the "published-only" mapping test deliberately.
- Follow-ups deliberately deferred from the Phase 03 review: PostgREST embedding for category/author lookups; `limit(21)` so an exactly-full final page does not mint a spurious cursor.
- Keep `docs/dump.md` untracked.
