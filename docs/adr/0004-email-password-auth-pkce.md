# 0004. Email/password auth, PKCE-only email links, and self-repairing profiles

Status: accepted (2026-12-12)

## Context

Phase 02 had to turn a Visitor into a Member on a public-browsing community app. The candidates were email + password, magic link, and OAuth. Magic link and OAuth add provider/native setup and (for OAuth) a redirect surface the app does not need yet. Product semantics also require a real community: an account should be tied to a confirmed address, and every published Tip needs a display name.

Two secondary problems shaped the design. Supabase email links can be delivered in an implicit flow (raw `access_token`/`refresh_token` in the URL fragment) or with PKCE. An implicit link is not bound to the device that requested it, so any crafted `tiptalk://` link could sign the app into the sender's account — a login-CSRF. Separately, the Phase 01 trigger normally creates the Profile row on sign-up, but a trigger failure or a repaired row can leave a confirmed Member without one; the app still has to let them finish onboarding without granting a client-facing `id` update.

## Decision

- **Email + password, with password reset by email.** Email confirmation stays **on**, matching production semantics. Sign-up shows a confirm-your-inbox state instead of entering the app.
- **Email links are PKCE only.** The Supabase client sets `flowType: "pkce"`; `tiptalk://reset-password?code=…` is exchanged with `exchangeCodeForSession`. Raw tokens in a deep link are parsed but never acted on.
- **Profile self-repair through a narrow insert grant.** `profiles_insert_own` (`id = auth.uid()`) plus `grant insert (id, display_name)` lets onboarding create a missing row. The client selects first, then inserts or updates — never upserts, because an upsert would also try to update `id`.

Rejected: magic link and OAuth for Phase 02 (deferred), implicit email links (forgeable), disabling confirmation for easier testing (changes production semantics to suit a local gap), and a table-wide profile insert grant (wider than the repair needs).

## Consequences

+ Unverified accounts cannot enter the app, and every Member has a name before publishing.
+ A forged link cannot install a session; the PKCE verifier only exists in the client that requested the email.
+ Onboarding repairs a bad identity without widening RLS beyond one owned row and two columns.
- Confirmation makes local sign-up depend on delivered email; the hosted default mailer is rate-limited, so AC1/AC5 stay open until SMTP is configured. Verified end to end on 2026-12-12 for everything except mailbox delivery.
- PKCE links only work on the device that requested the reset; a link opened elsewhere fails with "invalid or has expired" and needs a fresh request. That is the intended trade.
- The seed and `tests.create_member` must write GoTrue-compatible empty token columns, or password grants fail with `Database error querying schema`.
- Revisit magic link/OAuth in a later phase if sign-up friction is measured; the provider surface already supports adding them.
