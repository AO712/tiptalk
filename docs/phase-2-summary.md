# Phase 2 — Authentication

Implemented 2026-12-12. Mechanically green and verified live on Expo web against the hosted Supabase project. Email confirmation and reset delivery are the only acceptance criteria that could not be verified end to end.

## What shipped

- **Method:** email + password, with reset by email. Confirmation stays **on**, matching production semantics.
- **Provider:** `AuthProvider` / `useAuth` expose `session`, `member`, `loading`, `signIn`, `signUp`, `signOut`, `refreshMember`; sessions restore from AsyncStorage and follow Supabase auth-state changes.
- **Screens:** `app/(auth)/sign-in`, `sign-up`, `forgot-password`, `reset-password`, `onboarding`, framed by `AuthShell` (keyboard-safe scroll, warm canvas).
- **Routing:** public home stays public. `useRequireAuth` prompts sign-in with the intended route as `next`; sign-in returns there.
- **Profile:** sign-up sends `display_name` metadata; the Phase 01 trigger creates the row. If a signed-in Member has no profile, home sends them to the one-field onboarding repair.
- **Deep links:** `parseAuthRedirect` / `completeAuthRedirect` accept implicit tokens, PKCE codes, and provider errors; reset link target is `tiptalk://reset-password`.
- **Errors:** provider failures map to human copy (wrong credentials, unconfirmed email, existing account, weak password, rate limit, expired link, missing reset session, offline, neutral fallback).
- **UI primitives:** `Button`, `TextField`, and the `title` text variant.
- **Tests:** Jest 30 + `jest-expo` + RNTL 14, configured in `package.json` with `jest.setup.ts`; `npm test` added.
- **Database:** `20261212090000_profile_self_repair.sql` adds `profiles_insert_own` and `grant insert (id, display_name)` so onboarding can repair a missing row without an upsert that would need to update `id`.
- **Seed repair:** GoTrue password grants failed with `Database error querying schema` because the seeded `auth.users` rows had `NULL` token columns. The seed now writes GoTrue-compatible empty strings and repairs existing rows on conflict; `tests.create_member` does the same.

## Decisions

- Auth method: email + password. Magic link and OAuth deferred.
- Confirmation on: sign-up shows a "check your inbox" state instead of entering the app.
- Display name collected at sign-up and passed as `display_name` metadata; onboarding repairs missing/blank profiles.
- Password policy uses Supabase defaults; failures map to readable copy.
- `saveDisplayName` selects, then inserts or updates — never upserts — because the insert grant covers only `id` and `display_name`.

## Verification (all executed)

| Check | Result |
|---|---|
| `npm test` | 9 suites · 35 tests passed |
| `npm run test:db` | 6 files · 89 assertions passed |
| `npm run format:check` | passed |
| `npm run lint` | passed, 0 warnings |
| `npm run typecheck` | passed |
| `npx expo export --platform web` | passed; auth routes bundled |
| `npx expo-doctor` | 18/20; package versions aligned. The two failures are network lookups (`exp.host`, React Native Directory), not project findings |
| Live web — visitor | home renders; Sign in / Create account |
| Live web — sign-in | `maya@tiptalk.test` signs in; home shows "Welcome back, Maya Chen." |
| Live web — restore | full reload keeps the session and signed-in home |
| Live web — sign-out | session token removed; public home returns |
| Live web — wrong password | "Email or password is incorrect.", no navigation |
| Live web — screens | sign-up, forgot-password, reset-password render; onboarding redirects to sign-in when signed out |

Session persistence on web uses Supabase's AsyncStorage-backed store (localStorage under the hood). A native restart was not available to test.

## Deviations and blockers

- **AC1 (sign-up → confirm → profile) and AC5 (reset email → new password) are not ticked.** The project's built-in email service returns `429 over_email_send_rate_limit`, and there is no inbox to open links. The trigger, metadata path, redirect parsing, PKCE/implicit session exchange, and password update are covered by pgTAP/unit tests, but the delivered-email path is not.
  - To close these: configure SMTP in Supabase, then run one live sign-up with confirmation and one live reset.
- **RNTL 14 API:** `render`, `renderHook`, `fireEvent`, and `act` are async in this version. Tests were adjusted to the real API; assertions are unchanged.
- **Supabase CLI 2.109.0:** `db push` uses `--db-url=`; `--remote=` is no longer accepted.
- **Local tooling:** no Docker and no native simulator; verification is hosted DB + pgTAP + Expo web.

## Scope guard

No profile editing, avatars, public profiles, account deletion, email change, MFA, or social sign-in. Protected actions exist only as the guard hook until Phases 04–05 add the actions.
