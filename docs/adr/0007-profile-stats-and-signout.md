# 0007. Profile stats are read on demand; sign-out clears the query cache

Status: accepted (2026-12-15)

## Context

Phase 06 adds a self-only Profile tab: identity, join date, published-item count, likes received, the Member's content, and sign-out. The spec's hardstop required choosing between a denormalized like counter and an on-read aggregate before building. The phase also has to answer "signing out clears session and cached queries" while keeping RLS unchanged.

## Decision

- **Likes received is an on-read aggregate.** `fetchProfileStats` reads the Member's tip ids, then sums `tip_like_counts` for those ids. No `likes_count` column, no trigger, no migration. The public counts view is already the single source for like totals, and an author's tip set is small at MVP scale.
- **The avatar is an initials fallback only.** `avatar_url` stays null in the MVP; no Storage bucket, picker, or upload policy. A later phase can add upload behind its own secured bucket.
- **No public profiles.** The Profile tab is self-only and author names stay plain text, matching the spec's proposal.
- **My content moves to Profile.** The existing `MyContentList` and `useDeleteTip` are reused unchanged; the Create tab becomes authoring-only. `useDeleteTip` already invalidates the feed, removes the cached detail, and refreshes the list.
- **Sign-out clears the TanStack cache in `AuthProvider.signOut`.** The session owner is the right place for Member-scoped cache cleanup, so every future sign-out path is covered. The Profile screen then lands on `/`.
- **A failed profile read does not trap the Member.** My content and sign-out render outside the successful-profile branch; only the summary and name editor depend on the profile query.
- **Browsing stays available without an account.** The app already opens on the public feed; the sign-in screen now offers an explicit "Continue as a guest" path back to the public route (or the item that asked for sign-in).

Rejected: a denormalized counter (another value to keep correct for no measured gain), public profile routes (scope the MVP does not need), and an avatar upload (Storage RLS is a separate phase's work).

## Consequences

+ One source for like totals, no new schema, and no counter drift.
+ Sign-out leaves no Member-scoped reads behind, including on a shared device.
+ The Profile tab never blocks the rest of the app: content and sign-out survive a profile-read failure.
- Likes received costs one extra read per profile load; accepted for the MVP and cheap with the `tip_likes` primary-key index.
- Editing a name invalidates feed and detail caches so author names refresh, which costs a refetch on the next view.
- Guest mode is read-only by design: liking, saving, publishing, and the profile still require an account under RLS.
