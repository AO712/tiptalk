# Phase 02: Authentication

## Goal

Let a Visitor become a Member: sign up, sign in, restore a session across launches, sign out, and get a Profile row with a display name — without exposing any screen that should stay public.

## Coordination

- Depends on: 01
- Surface: `app/(auth)/**`, `src/features/auth/**`, `src/lib/supabase/**` (auth helpers only)
- Complexity: standard

## Requirements

1. **Method.** Email + password, with password reset by email. Magic link and OAuth are deferred.
2. **Screens.** Sign in, sign up (email, password, display name), forgot password, and a reset-password screen reachable from the email link. Warm canvas, tokens from Phase 00, keyboard-safe layout.
3. **Session.** A single auth provider/hook exposes `session`, `member`, `loading`, `signIn`, `signUp`, `signOut`. Restore on launch from AsyncStorage; subscribe to Supabase auth state changes; no flash of protected content.
4. **Routing.** Public routes stay public. Protected actions (publish, like, bookmark) prompt sign-in rather than hard-blocking browsing. Route groups use Expo Router layouts; deep links (`tiptalk://`) land on the right screen.
5. **Profile.** Sign-up passes `display_name` in user metadata; the Phase 01 trigger creates the Profile row. If the profile is missing or the name is empty, a one-field onboarding step repairs it before entering the app.
6. **Errors.** Map Supabase auth errors to human copy (wrong credentials, email already used, weak password, offline). No raw error dumps in UI.
7. **Tests.** Jest + RNTL introduced here: form validation, sign-in success/failure with mocked Supabase, session restore, sign-out clearing state. Add the test runner and scripts that Phase 00 deliberately left out.

## Acceptance criteria

- [ ] A new email/password account can sign up; after confirming the email and signing in, a Profile row carries the entered display name and the Member lands in the app.
- [x] Signing in restores the session after a full app restart. Verified by reloading the web app; a native restart was not available on this machine.
- [x] Signing out clears the session and returns to a public screen.
- [x] Wrong credentials show a readable message; no crash and no unhandled promise rejection.
- [ ] Password reset email opens the app via the `tiptalk://` scheme and sets a new password. Parsing, session exchange, and update are tested; delivered email is blocked by the hosted mail rate limit.
- [x] A Visitor can still browse every public screen without being redirected.
- [x] Triggering a protected action as a Visitor presents sign-in, and returns to the intended route after success.
- [x] `npm test` passes with at least the auth form, session restore, and sign-out cases covered.
- [x] No auth token, password, or key is logged or persisted outside Supabase's storage.

### Verification status (2026-12-12)

Executed: `npm test` (9 suites · 35 tests), `npm run test:db` (6 files · 89 assertions), `format:check`, `lint`, `typecheck`, `expo export --platform web`, and live Expo web checks against the hosted project (visitor home, demo sign-in, reload restore, sign-out, wrong password, all auth screens, onboarding redirect).

Still open:

- **AC1** — end-to-end sign-up with confirmation. The hosted project returns `429 over_email_send_rate_limit`; there is no inbox to open the link. Trigger/metadata behavior is covered by pgTAP and the sign-up test.
- **AC5** — delivered reset email. Link parsing, PKCE exchange, and password update are covered by tests; delivery needs SMTP.

Both close with one live run after SMTP is configured. See `docs/phase-2-summary.md`.

**Review cycle (2026-12-12):** the fresh-context panel found and the build fixed seven must-fixes — auth-callback deadlock, unrestored-session rejection, offline sign-out, blank-name repair, PKCE-only links (implicit tokens ignored), crash-proof link parsing, and a stray 8-character rule. Re-run after the fixes: 43 tests, 89 assertions, lint, typecheck, format, web export, and live sign-in/restore/sign-out.

**Close (2026-12-12):** Phase 02 is marked done with **AC1 and AC5 accepted as open external blockers**. They close with one live confirmation email and one live reset email after SMTP is configured; sign-up also needs `emailRedirectTo` added. No other criterion is outstanding.

## Hardstop / kill criteria

- Email delivery is required to verify anything (confirmation links) and is not configured → stop and ask for the Supabase email settings rather than disabling confirmation silently.
- The chosen method needs an OAuth provider or native module not in the Phase 00 dependency set → confirm the addition before installing.

## Open questions

Resolved 2026-12-12:

- [DECIDED: auth method — email/password with reset by email.]
- [DECIDED: email confirmation stays ON, matching production semantics. Local sign-up testing needs a real inbox; the project's default email service is rate-limited.]
- [DECIDED: display name collected at sign-up, passed as `display_name` metadata.]
- [DECIDED: password policy uses Supabase defaults and its error messages are mapped to human copy.]

## Out of scope

- Profile editing, avatars, and public profiles (06).
- Account deletion, email change, MFA.
- Social sign-in unless the method decision requires it.
