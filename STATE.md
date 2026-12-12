# State

Last updated: 2026-12-12 · Branch: main (level with `origin/main`; review fixes uncommitted)

## Current state

- **Phase 00 and Phase 01 are complete and pushed.** Phase 00: Expo SDK 58 foundation, NativeWind, lint/typecheck/CI, web export (`e60558d`, review `6ee87f7`). Phase 01: schema, RLS, grants, seed, generated types (`c8d97f5`, fixes `49b8500`, `4230e7d`).
- **Phase 02 is implemented, reviewed, and mechanically green; the close call is next.**
  - `feat(phase-02)` `a534fe2`: email/password auth, provider/session restore, sign-in/up/forgot/reset/onboarding screens, route guard, profile self-repair migration, Jest + RNTL.
  - `fix(seed)` `41b4f02`: GoTrue-compatible token columns for demo users.
  - `docs(phase-02)` `67fac0c`: spec status, summary, Supabase docs, ROADMAP, CLAUDE.
  - `chore(phase-02)` `1ded626`: handoff state.
  - **Uncommitted:** the review cycle's seven must-fixes — auth-callback deadlock, session-restore rejection, offline sign-out, blank-name repair, PKCE-only links, crash-proof link parsing, and the stray 8-character rule.
- Expo **58.1.3**, Expo Router **58.1.0**, React Native **0.88.2**, React **19.3.0**. `expo-doctor` 20/20.
- `npm test` → **9 suites · 43 tests passed**. `npm run test:db` → **6 files · 89 assertions passed**. `format:check`, `lint`, `typecheck`, and `expo export --platform web` pass.
- Hosted Supabase `vjltybfxbijadiayobtg` has migrations through `20261212090000_profile_self_repair.sql`. Seed data was re-applied with the GoTrue token fix.
- Live Expo web checks passed: visitor home, demo sign-in (`maya@tiptalk.test`), session restore after reload, sign-out clearing storage, wrong-password copy, all auth screens, onboarding redirect.
- Typed routes are regenerated in `.expo/types/router.d.ts` (gitignored).

## In flight

- The Phase 02 review fixes are in the working tree; commit and push them, then `/ps-close`.
- Review panel: correctness, parsimony, product, and security passed with notes; all must-fixes verified in a delta pass (`panel: light — providers none installed, bars inline; security own fresh judge`).
- A Metro dev server is running at `http://localhost:8081` from this session. Stop it before handing the machine over if it is no longer useful.

## Next steps

1. Commit the review fixes (`fix(phase-02): close review findings`) and push `main`.
2. Run `/ps-close` for the ship call.
3. Configure SMTP in Supabase, then verify the two open Phase 02 criteria live: sign-up → confirmation email → sign-in → profile name; reset email → `tiptalk://reset-password` → new password. Add `emailRedirectTo` to sign-up first.
4. Phase 03: add the `security definer` like-count view before the feed needs counts.

## Blockers / open issues

- **Email delivery:** the hosted project returns `429 over_email_send_rate_limit`; AC1 and AC5 in `specs/02-auth.md` stay open until SMTP is configured and one live message of each kind is verified. Sign-up also needs `emailRedirectTo` before AC1 can return through `tiptalk://`.
- **Security:** the database connection string was printed once in a CLI error transcript on 2026-12-12. Rotate the database password in the Supabase dashboard and update `.env.supabase.local`.
- No Docker: `supabase db reset` / `supabase test db --remote` cannot run; use `npm run test:db`. See ADR 0003.
- No Android SDK or iOS simulator; device checks are Expo Go / web only. Session restore was verified by web reload, not a native relaunch.
- Supabase CLI 2.109.0 uses `--db-url=`; `--remote=` is rejected.
- Demo accounts (`maya@tiptalk.test`, `noah@tiptalk.test`, password `tiptalk-demo`) are live and must be removed/rotated in Phase 07.
- `guide_steps` position uniqueness is immediate; Phase 04 reordering must renumber or defer the constraint.
- `tip_likes`/`bookmarks` are private; public counts need a definer view (Phase 03).
- Keep `docs/dump.md` untracked.
