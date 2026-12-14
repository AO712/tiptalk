# Phase 06: Profile & my content

## Goal

Give a Member a place to see who they are in the product and manage what they've shared: profile summary, their published Tips and Guides, edit and delete paths, and sign-out.

## Coordination

- Depends on: 02, 04
- Surface: `app/(tabs)/profile/**`, `src/features/profile/**`
- Complexity: standard

## Requirements

1. **Profile screen.** Display name, avatar (initials fallback — no upload in the MVP), join date, and counts: published items, likes received. Warm, calm layout consistent with Phase 00 tokens.
2. **Edit profile.** Change display name; no avatar edit. Validation mirrors the auth rules; optimistic save with rollback, and the new name is reflected on the Member's published content.
3. **My content.** The Member's Tips and Guides with kind, Category, and created date, newest first; row actions: edit (Phase 04 form) and delete (confirmation + feed/detail invalidation). The list moves from the Create tab to the Profile screen.
4. **Sign out.** Visible on the profile screen; confirms, clears session and cached queries, returns to the public feed. The Home feed header no longer carries a sign-out action.
5. **Public profiles.** Deferred: the Profile tab is self-only and author names are not tappable in the MVP.
6. **Tests.** Profile query rendering, edit validation and save, My content list states, delete flow, and sign-out cache clearing.

## Decisions

- **Likes received is an on-read aggregate.** Fetch the Member's tip ids, then sum the existing public `tip_like_counts` view. No migration, no denormalized counter, no drift. The PK index on `tip_likes` makes the filtered aggregate cheap at MVP scale.
- **Initials-only avatar.** `avatar_url` stays null; the screen renders initials from the display name. No Storage bucket, picker, or upload RLS this phase.
- **No public profiles.** No route for another Member's profile; author names remain plain text.
- **My content moves to Profile.** `MyContentList` is reused unchanged; the Create tab becomes authoring-only.
- **Sign-out clears the TanStack cache** in `AuthProvider.signOut`, so every sign-out path (not just the Profile button) leaves no Member-scoped data behind.
- **Account deletion is out of scope** (also listed under Out of scope).

## Acceptance criteria

- [x] The profile shows the signed-in Member's name, avatar/initials, join date, item count, and likes received.
- [x] Editing the display name persists across restart and is reflected on the Member's published content.
- [x] My content lists only the Member's items, newest first, with edit and delete actions that work.
- [x] Deleting from My content removes the item from feed, detail, and the list.
- [x] Signing out from the profile clears session and cached queries and lands on the public feed.
- [x] A Visitor never sees a profile screen or its data.
- [x] `npm test` covers rendering, title save, list states, delete, and sign-out.

## Hardstop / kill criteria

- Likes-received needs a denormalized counter or costly aggregation → confirm the approach (counter trigger vs on-read aggregate) before building; stop if it requires a schema change outside a migration.
- Avatar upload is requested but storage RLS cannot be secured in this phase → ship initials-only and defer upload.

## Open questions

None — resolved in Decisions above (2026-12-15).

## Out of scope

- Following, activity feeds, badges.
- Account deletion, email change, MFA.
- Moderation history.
