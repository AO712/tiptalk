# Phase 05: Likes & bookmarks

## Goal

Close the loop between reading and keeping: a Member can like a Tip or Guide, bookmark it for later, and find saved items in one place — with optimistic updates that never lie about what the server stored.

## Coordination

- Depends on: 02, 03
- Surface: `app/(tabs)/saved.tsx`, `src/features/likes/**`, `src/features/bookmarks/**`, `src/features/tips/**` (detail integration only)
- Complexity: standard

## Requirements

1. **Like.** Toggle from feed cards and detail. Optimistic count and state; rollback with a message on failure; at most one like per Member per item enforced by the schema.
2. **Bookmark.** Toggle from detail (and optionally cards). Optimistic state; rollback on failure. No public count.
3. **Signed-out behavior.** Visitors see the controls and are routed to sign-in on tap; after auth they return to the item. No silent no-ops.
4. **Saved tab.** Lists the Member's bookmarks, newest saved first, with the same card component as the feed; empty state with a route back to browsing; unsaves remove the row immediately.
5. **Cache coherence.** Liking in the feed updates the detail screen and vice versa; unbookmarking in Saved updates the detail control. One query-key strategy, no duplicated sources of truth.
6. **Tests.** Optimistic update and rollback unit tests; Saved list rendering and empty state; Visitor → sign-in prompt behavior; cache coherence across two screens.

## Acceptance criteria

- [x] Liking updates the count immediately, persists after restart, and unliking reverses it.
- [x] A failed like shows a message and restores the previous count.
- [x] Bookmarking from detail appears in Saved without a manual refresh.
- [x] Unbookmarking removes the item from Saved immediately and flips the detail control.
- [x] A Visitor tapping like or bookmark reaches the auth flow; returning completes the original action.
- [x] The same item's like state agrees between feed, detail, and Saved at all times.
- [x] A duplicate like or bookmark is rejected by the database, not merely hidden by the UI.
- [x] `npm test` covers optimistic success, rollback, and the Visitor prompt.

## Hardstop / kill criteria

- Optimistic updates require a cache library beyond TanStack Query or a global store → stop and justify the addition; no new state library without approval.
- Cache coherence cannot be achieved without duplicating item data in multiple stores → simplify to server state + invalidation instead.

## Open questions

Resolved at build start, 2026-12-13:

- [DECIDED: like counts visible to Visitors — yes, read-only. Already the state from Phase 03 via `tip_like_counts`.]
- [DECIDED: bookmark button scope — detail **and** feed cards. Cards get a bookmark toggle next to the like control.]
- [DECIDED: haptic feedback — defer. `expo-haptics` stays pruned.]
- [DECIDED: Visitor → sign-in → the pending like/bookmark is applied automatically on the same item after auth completes. A tiny pending-action ref (no new state library) records the intent; sign-in returns to the item and the mutation fires once.]

## Out of scope

- Comments, sharing, notifications for likes.
- Bookmark folders or notes.
- Recommendation signals.
