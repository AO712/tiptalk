# Phase 06: Profile & my content

## Goal

Give a Member a place to see who they are in the product and manage what they've shared: profile summary, their published Tips and Guides, edit and delete paths, and sign-out.

## Coordination

- Depends on: 02, 04
- Surface: `app/(tabs)/profile/**`, `src/features/profile/**`
- Complexity: standard

## Requirements

1. **Profile screen.** Display name, avatar (uploaded image or initials fallback), join date, and counts: published items, likes received. Warm, calm layout consistent with Phase 00 tokens.
2. **Edit profile.** Change display name; avatar edit only if image upload is confirmed. Validation mirrors the auth rules; optimistic save with rollback.
3. **My content.** A tab or segment listing the Member's Tips and Guides with status, kind, Category, and created date; row actions: edit (Phase 04 form) and delete (confirmation + feed invalidation).
4. **Sign out.** Visible on the profile screen; confirms, clears session and caches, returns to the public feed.
5. **Public profiles.** [OPEN: viewing another Member's profile — proposal: defer; author names are tappable only when profiles are public.]
6. **Tests.** Profile query rendering, edit validation and save, My content list states, delete flow, and sign-out cache clearing.

## Acceptance criteria

- [ ] The profile shows the signed-in Member's name, avatar/initials, join date, item count, and likes received.
- [ ] Editing the display name persists across restart and is reflected on the Member's published content.
- [ ] My content lists only the Member's items, newest first, with edit and delete actions that work.
- [ ] Deleting from My content removes the item from feed, detail, and the list.
- [ ] Signing out from the profile clears session and cached queries and lands on the public feed.
- [ ] A Visitor never sees a profile screen or its data.
- [ ] `npm test` covers rendering, title save, list states, delete, and sign-out.

## Hardstop / kill criteria

- Likes-received needs a denormalized counter or costly aggregation → confirm the approach (counter trigger vs on-read aggregate) before building; stop if it requires a schema change outside a migration.
- Avatar upload is requested but storage RLS cannot be secured in this phase → ship initials-only and defer upload.

## Open questions

- [OPEN: public profiles — proposal: defer; no profile routes for other Members in the MVP.]
- [OPEN: avatar upload — proposal: initials in the MVP, image in a later phase.]
- [OPEN: account deletion — not planned; ask before implementing.]

## Out of scope

- Following, activity feeds, badges.
- Account deletion, email change, MFA.
- Moderation history.
