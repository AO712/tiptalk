# Phase 03: Public browsing

## Goal

Make the product readable: a Visitor opens the app, browses a warm feed, filters by Category, and reads a Tip or a step-by-step Guide — fast, with real loading, empty, and error states.

## Coordination

- Depends on: 01
- Surface: `app/(tabs)/**`, `app/tip/[id].tsx`, `src/features/feed/**`, `src/features/categories/**`, `src/features/tips/**`
- Complexity: standard

## Requirements

1. **Data layer.** Install TanStack Query (and `lucide-react-native` for icons, `date-fns` for relative timestamps). Feature-owned query keys and API functions over the typed Supabase client; page size 20 with cursor pagination. Ordering is **newest first** (`created_at desc, id desc`) — no ranking; the `id` tiebreaker keeps pages stable on equal timestamps.
2. **Feed.** Card list with title, a two-line excerpt (**first 160 characters of `body`, cut on a word boundary**), Category, author name, relative time, and like count. Category filter row (All + eight categories), pull-to-refresh, infinite scroll, and skeleton/empty/error states that don't shift layout.
3. **Detail.** One screen handles both kinds: a Tip shows its body; a Guide shows its intro then numbered Steps in order. Shows author, Category, and published time. Like/bookmark controls are present but prompt sign-in for Visitors (wired in Phase 05).
4. **Navigation.** Tab layout with Home and Saved placeholders; tip detail as a stack route. Typed routes enabled; back navigation preserves feed scroll position. A Visitor signs in from a small **header action on Home**; there is no auth gate on any read path.
5. **Resilience.** Offline and slow-network behavior is honest: cached feed shows with a "last updated" state; a failed refresh keeps the old list and offers retry.
6. **Read-only like counts.** A Phase 03 migration adds `public.tip_like_counts` — a security-definer view exposing only `(tip_id, count)`, granted to `anon` and `authenticated`. Individual `tip_likes` rows stay private to their member; the likes policy is not loosened. pgTAP covers anon reading counts but not likes rows.
7. **Pagination indexes.** Amends Phase 01 with `tips(created_at desc, id desc)` and `tips(category_id, created_at desc, id desc)` for the cursor read paths (hardstop: amend 01, not ad-hoc SQL).
8. **Tests.** Jest + RNTL: card and detail rendering from fixtures, empty/error states, category filter interaction, and API mapping (published-only, ordering, pagination). "Published-only" currently means every row in `tips` — there is no status column until Phase 04; the mapping test pins that so 04 must extend it deliberately.

## Acceptance criteria

- [x] The feed loads the newest 20 published Tips and Guides and appends the next page on scroll.
- [x] Filtering by each of the eight Categories returns only that Category's content, and "All" restores the full feed.
- [x] A Tip detail renders its body; a Guide detail renders every Step in position order.
- [x] A Visitor can perform every read action with no account and is never blocked by an auth gate.
- [x] Empty, loading, error, and offline states are all reachable in tests and render without crashes.
- [x] `npm test` covers card/detail rendering, the filter, and pagination mapping.
- [x] The feed does not re-fetch unchanged pages when navigating back from a detail screen.
- [x] No publish/edit UI is reachable from browsing screens.

## Hardstop / kill criteria

- Feed queries require indexes not defined in Phase 01, or the plan needs a schema change → stop and amend 01 rather than adding ad-hoc SQL.
- Pagination cannot be made stable without a tiebreaker on equal timestamps → add an id tiebreaker in the data layer, not a client-side sort hack.

## Open questions

Resolved 2026-12-12 before the build:

- [DECIDED: feed ordering — newest first (`created_at desc, id desc`); no ranking or trending.]
- [DECIDED: like counts — shown read-only in the MVP through the `tip_like_counts` security-definer view; mutations still land in 05.]
- [DECIDED: excerpt — first 160 characters of `body`, cut on a word boundary, derived client-side; no summary column.]
- [DECIDED: auth entry — "Sign in" header action on Home; signed-in Members get an account action; no read path is gated.]

## Out of scope

- Publishing, editing, deleting content (04).
- Working like/bookmark mutations (05).
- Search, comments, sharing, push notifications.
