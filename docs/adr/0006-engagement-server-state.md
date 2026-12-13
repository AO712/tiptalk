# 0006. Engagement state is server state + invalidation, with a tiny pending ref for the signed-out flow

Status: accepted (2026-12-13)

## Context

Phase 05 adds likes and bookmarks with optimistic updates that "never lie about what the server stored", and a Visitor flow where tapping like/save routes to sign-in and then completes the action. The phase's hardstop forbids a global state library: coherence must come from TanStack Query, not from duplicating item data in a client store.

## Decision

- **Button state is a "mine" set, not a field on the item.** `useMyLikes` / `useMyBookmarks` cache the Member's liked/saved tip ids under one key each and expose a `Set`. Feed cards, Saved cards, and detail all derive `liked`/`bookmarked` from these sets, so there is one source of truth and no duplicated `liked`/`bookmarked` booleans to keep in sync.
- **Counts live where they already are** — `likeCount` on feed pages and the detail cache — and are bumped ±1 optimistically together with the mine set, then reconciled by invalidating feed/detail/mine on settle. Rollback restores the exact prior cache snapshot on error.
- **The signed-out intent is a module-level pending ref** (`pending-action.ts`), not a store: the tap records `{ type, tipId }`, routes to `/sign-in?next=/tip/:id`, and the detail screen — the `next` target — takes and applies it once auth resolves. Pending is always an *add* (`liked: false`), so a returning account that already saved the item is never silently unsaved.

Rejected: a Zustand/global store (forbidden by the phase hardstop), embedding `liked`/`bookmarked` in feed/detail payloads (would couple the public, auth-agnostic feed cache to a specific viewer and its key), and a `Promise`-based pending queue (overkill for a single in-flight intent).

## Consequences

+ Like/bookmark state agrees across feed, detail, and Saved through one key each, with no duplicated item data.
+ A failed mutation restores the exact prior count and button state; a successful one reconciles with the server.
+ No new dependency; the pending ref is a few lines and testable in isolation.
- Likes trigger a feed/detail refetch on settle, so each like is a network round-trip — accepted in exchange for "never lie".
- The pending action is dropped if a Visitor reaches sign-up instead of sign-in (the `next` param and the ref do not survive the sign-up confirmation hop). Acceptable for the MVP; revisit if sign-up friction is measured.
