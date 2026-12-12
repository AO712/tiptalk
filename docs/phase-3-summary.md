# Phase 3 — Public browsing

Implemented 2026-12-12. Mechanically green and smoke-tested live on Expo web against the hosted Supabase project. No native device or simulator run was available.

## What shipped

- **Data layer:** TanStack Query with feature-owned keys. `fetchFeedPage` reads newest first (`created_at desc, id desc`), 20 per page, and continues with a keyset cursor built from the last row — never an offset. `fetchTipDetail` returns a Tip, or a Guide with its Steps in position order.
- **Feed:** Home tab with cards (title, 160-character word-boundary excerpt, Category, author, relative time, like count), All + eight Categories, pull-to-refresh, infinite scroll, layout-stable skeleton, empty, error, and offline/stale states.
- **Detail:** `app/tip/[id].tsx` renders a Tip's body, or a Guide's intro plus numbered Steps, with author, Category, and published time. Like and Save prompt Visitors to sign in; the mutations themselves land in Phase 05.
- **Navigation:** `app/(tabs)/` with Home and a Saved placeholder; root `app/index.tsx` removed; the profile repair moved into `useProfileRepair` so it follows the tab stack. Sign-in/sign-out is a header action on Home. No read path is gated.
- **Reading state:** the feed caches for five minutes (`staleTime`), so returning from a detail screen does not refetch, and a failed refresh keeps the list with a "showing tips from …" banner and Retry.
- **Database:** `20261212120000_phase03_feed_reads.sql` adds `tip_like_counts` — a security-definer view exposing only `(tip_id, likes)`, readable by `anon` — plus the two keyset indexes. `20261212130000_phase03_drop_superseded_index.sql` drops Phase 01's `tips(category_id, created_at desc)`, which the new category index supersedes.
- **Tests:** `src/features/feed/__tests__`, `src/features/tips/__tests__`, `src/features/auth/__tests__/profile-repair-test.tsx`, and pgTAP `07-like-counts.test.sql`.

## Decisions

- Feed ordering is newest first with an `id` tiebreaker. No ranking, no trending.
- Like counts are read-only in the MVP, from `tip_like_counts`. `tip_likes` rows stay private to their member; the likes policy was not loosened.
- The excerpt is derived client-side from `body` — first 160 characters, cut on a word boundary. No stored summary column.
- Auth entry is a header action on Home. Browsing never redirects a Visitor.
- "Published-only" currently means every row in `tips`; the mapping test pins that so Phase 04 must extend it deliberately.
- New pagination indexes are an amendment to Phase 01, recorded in `specs/01-data-model.md`, not ad-hoc SQL.

## Verification (all executed)

| Check | Result |
|---|---|
| `npm test` | 15 suites · 95 tests passed |
| `npm run test:db` | 7 files · 98 assertions passed |
| `npm run format:check` | passed |
| `npm run lint` | passed, 0 warnings |
| `npm run typecheck` | passed |
| `npx expo export --platform web` | passed |
| Live web — feed | 5 seeded tips render newest first with counts (2, 1, 0, …) from the view |
| Live web — filter | Cooking returns only the two Cooking items; All restores the feed |
| Live web — detail | Guide shows "Steps" 1–3 in order; a Tip shows body only |
| Live web — auth entry | Visitor sees "Sign in"; a signed-in Member sees "Sign out" |
| Live web — visitor write | Like from a Visitor lands on sign-in; reading is never blocked |
| Live web — back | Returning from a detail keeps the filtered feed and issues no new `tips` request |

The keyset predicate was also probed directly against PostgREST with a real `2026-12-11T14:05:25.330506+00:00` cursor; page 2 resumed strictly after the cursor. That exact timestamp shape is now a unit test, because the mock previously only exercised a `Z` ISO string.

## Review cycle (2026-12-12)

A fresh-context panel reviewed the diff (correctness ×2, parsimony, security). Fixes applied:

1. **Duplicate index.** The new category index made Phase 01's `tips(category_id, created_at desc)` a redundant strict prefix. It is dropped, and both surviving indexes are pinned by `pg_get_indexdef` (column order and direction), not by name.
2. **Profile read failure bounced a Member into onboarding.** A failed `profiles` read was indistinguishable from "no profile". `AuthProvider` now exposes `memberFailed`, and `useProfileRepair` only redirects after a successful read that found nothing.
3. **The "last updated" state was never rendered.** The stale banner now shows when the cached feed was loaded and also appears when the next page failed (`isFetchNextPageError`, which `isRefetchError` does not cover).
4. Cached detail data is no longer covered by a full-screen error when a background refetch fails.
5. A deep-linked detail's Back falls back to Home instead of doing nothing.
6. Changing the Category filter remounts the list, so the reader lands at the top instead of at a stale scroll offset.
7. A failed Category read offers Retry instead of silently showing only "All".
8. Cards and detail say "1 like", not "1 likes".
9. Removed double card spacing (`gap` plus a separator), a duplicated `kindOf`, the redundant second Steps sort, and three unused theme tokens.
10. The web `ScrollView` base style (`flexGrow: 1, flexBasis: 0`) stretched the Category chips to half the screen; the row now sizes to its chips.

Three review notes were deliberately left as follow-ups, not fixes:

- **Three batch lookups per page** (categories, authors, counts). PostgREST could embed categories and authors, but counts must come from the view regardless, so the page would still need one extra request. Worth doing in Phase 04 if the profile reads show up in traces.
- **A page of exactly 20 mints a cursor even when nothing follows.** Costs one empty request and a brief footer spinner. Fixing it (`limit(21)`, slice, cursor only if the extra row existed) is better done when seed volume makes it observable.
- **The feed-cache test pins `staleTime`, not scroll restoration.** Scroll preservation comes from the stack keeping the screen mounted; there is no navigation-level assertion of it.

## Deviations and blockers

- **Live device check:** none. No Android SDK, no iOS simulator; verification is Expo web + Jest.
- **`expo export` and Metro** both warn about `expo-router`'s internal `ImageBackground` deprecation. Not our code.
- **Pre-existing, untouched:** SMTP for confirmation/reset (Phase 02 AC1/AC5) and rotation of the database password exposed in earlier terminal transcripts.

## Scope guard

No publishing, editing, deleting, search, comments, sharing, or working like/bookmark mutations. Like and Save are present but prompt sign-in only.
