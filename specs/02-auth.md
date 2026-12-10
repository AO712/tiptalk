# Phase 02: Authentication

## Goal

Let a Visitor become a Member: sign up, sign in, restore a session across launches, sign out, and get a Profile row with a display name — without exposing any screen that should stay public.

## Coordination

- Depends on: 01
- Surface: `app/(auth)/**`, `src/features/auth/**`, `src/lib/supabase/**` (auth helpers only)
- Complexity: standard

## Requirements

1. **Method.** [OPEN: auth method — proposal: email + password for the MVP, with password reset by email; magic link and OAuth deferred.]
2. **Screens.** Sign in, sign up (email, password, display name), forgot password, and a reset-password screen reachable from the email link. Warm canvas, tokens from Phase 00, keyboard-safe layout.
3. **Session.** A single auth provider/hook exposes `session`, `member`, `loading`, `signIn`, `signUp`, `signOut`. Restore on launch from AsyncStorage; subscribe to Supabase auth state changes; no flash of protected content.
4. **Routing.** Public routes stay public. Protected actions (publish, like, bookmark) prompt sign-in rather than hard-blocking browsing. Route groups use Expo Router layouts; deep links (`tiptalk://`) land on the right screen.
5. **Profile.** Sign-up passes `display_name` in user metadata; the Phase 01 trigger creates the Profile row. If the profile is missing or the name is empty, a one-field onboarding step repairs it before entering the app.
6. **Errors.** Map Supabase auth errors to human copy (wrong credentials, email already used, weak password, offline). No raw error dumps in UI.
7. **Tests.** Jest + RNTL introduced here: form validation, sign-in success/failure with mocked Supabase, session restore, sign-out clearing state. Add the test runner and scripts that Phase 00 deliberately left out.

## Acceptance criteria

- [ ] A new email/password account can sign up, receives a Profile row with the entered display name, and lands in the app.
- [ ] Signing in restores the session after a full app restart.
- [ ] Signing out clears the session and returns to a public screen.
- [ ] Wrong credentials show a readable message; no crash and no unhandled promise rejection.
- [ ] Password reset email opens the app via the `tiptalk://` scheme and sets a new password.
- [ ] A Visitor can still browse every public screen without being redirected.
- [ ] Triggering a protected action as a Visitor presents sign-in, and returns to the intended action after success.
- [ ] `npm test` passes with at least the auth form, session restore, and sign-out cases covered.
- [ ] No auth token, password, or key is logged or persisted outside Supabase's storage.

## Hardstop / kill criteria

- Email delivery is required to verify anything (confirmation links) and is not configured → stop and ask for the Supabase email settings rather than disabling confirmation silently.
- The chosen method needs an OAuth provider or native module not in the Phase 00 dependency set → confirm the addition before installing.

## Open questions

- [OPEN: auth method — email/password (proposal) vs magic link vs OAuth.]
- [OPEN: sign-up confirmation — Supabase email confirmation on (proposal for production) vs off for local development.]
- [OPEN: display name — collected at sign-up (proposal) vs a separate onboarding screen.]
- [OPEN: minimum password policy — rely on Supabase defaults (proposal).]

## Out of scope

- Profile editing, avatars, and public profiles (06).
- Account deletion, email change, MFA.
- Social sign-in unless the method decision requires it.
