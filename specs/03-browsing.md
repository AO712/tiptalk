# Phase 03: Public browsing

## Goal

Make the product readable: a Visitor opens the app, browses a warm feed, filters by Category, and reads a Tip or a step-by-step Guide — fast, with real loading, empty, and error states.

## Coordination

- Depends on: 01
- Surface: `app/(tabs)/**`, `app/tip/[id].tsx`, `src/features/feed/**`, `src/features/categories/**`, `src/features/tips/**`
- Complexity: standard

## Requirements

1. **Data layer.** Install TanStack Query (and `lucide-react-native` for icons, `date-fns` for relative timestamps). Feature-owned query keys and API functions over the typed Supabase client; page size 20 with cursor pagination. [OPEN: feed ordering — proposal: newest first; no ranking.]
2. **Feed.** Card list with title, a two-line excerpt, Category, author name, relative time, and like count. Category filter row (All + eight categories), pull-to-refresh, infinite scroll, and skeleton/empty/error states that don't shift layout.
3. **Detail.** One screen handles both kinds: a Tip shows its body; a Guide shows its intro then numbered Steps in order. Shows author, Category, and published time. Like/bookmark controls are present but prompt sign-in for Visitors (wired in Phase 05).
4. **Navigation.** Tab layout with Home and Saved placeholders; tip detail as a stack route. Typed routes enabled; back navigation preserves feed scroll position.
5. **Resilience.** Offline and slow-network behavior is honest: cached feed shows with a "last updated" state; a failed refresh keeps the old list and offers retry.
6. **Tests.** Jest + RNTL: card and detail rendering from fixtures, empty/error states, category filter interaction, and API mapping (published-only, ordering, pagination).

## Acceptance criteria

- [ ] The feed loads the newest 20 published Tips and Guides and appends the next page on scroll.
- [ ] Filtering by each of the eight Categories returns only that Category's content, and "All" restores the full feed.
- [ ] A Tip detail renders its body; a Guide detail renders every Step in position order.
- [ ] A Visitor can perform every read action with no account and is never blocked by an auth gate.
- [ ] Empty, loading, error, and offline states are all reachable in tests and render without crashes.
- [ ] `npm test` covers card/detail rendering, the filter, and pagination mapping.
- [ ] The feed does not re-fetch unchanged pages when navigating back from a detail screen.
- [ ] No publish/edit UI is reachable from browsing screens.

## Hardstop / kill criteria

- Feed queries require indexes not defined in Phase 01, or the plan needs a schema change → stop and amend 01 rather than adding ad-hoc SQL.
- Pagination cannot be made stable without a tiebreaker on equal timestamps → add an id tiebreaker in the data layer, not a client-side sort hack.

## Open questions

- [OPEN: feed ordering — newest first (proposal); trending is out of scope.]
- [OPEN: show like counts in the MVP even though liking lands in 05? Proposal: read-only counts yes.]
- [OPEN: excerpt rule — first 160 characters of body (proposal) vs a stored summary field.]

## Out of scope

- Publishing, editing, deleting content (04).
- Working like/bookmark mutations (05).
- Search, comments, sharing, push notifications.
