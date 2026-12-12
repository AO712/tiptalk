# State

Last updated: 2026-12-12 · Branch: main (level with `origin/main`)

## Current state

- **Phases 00, 01, and 02 are complete.** Phase 02 was closed 2026-12-12 with two acceptance criteria accepted as open external blockers (see below).
  - Phase 00: Expo SDK 58 foundation, NativeWind, lint/typecheck/CI, web export — `e60558d`, review `6ee87f7`.
  - Phase 01: schema, RLS, grants, seed, generated types, 89 pgTAP assertions — `c8d97f5`, `49b8500`, `4230e7d`.
  - Phase 02: `feat` `a534fe2`, GoTrue seed fix `41b4f02`, docs `67fac0c`, handoff `1ded626`, review fixes `a75651e`.
- Expo **58.1.3**, Expo Router **58.1.0**, React Native **0.88.2**, React **19.3.0**. `expo-doctor` 20/20.
- Gates at head: `npm test` → **9 suites · 43 tests**; `npm run test:db` → **6 files · 89 assertions**; `format:check`, `lint`, `typecheck`, `expo export --platform web` all pass.
- Hosted Supabase `vjltybfxbijadiayobtg` has migrations through `20261212090000_profile_self_repair.sql`; seed re-applied with GoTrue-compatible token columns.
- Auth decisions recorded in [docs/adr/0004-email-password-auth-pkce.md](docs/adr/0004-email-password-auth-pkce.md): email/password, confirmation on, PKCE-only email links, self-repairing profiles.
- Live web verified after the review fixes: sign-in (`maya@tiptalk.test`), reload restore, sign-out clearing storage, wrong-password copy, forged reset link creating no session, malformed link not crashing.

## In flight

- Nothing. Working tree is clean apart from the untracked `docs/dump.md`.
- A Metro dev server may still be running at `http://localhost:8081` from this session. Stop it if it is no longer useful.

## Next steps

1. **Close AC1/AC5:** configure SMTP in Supabase, add `emailRedirectTo` to sign-up, then run one live sign-up with confirmation and one live password reset. Tick the two criteria in `specs/02-auth.md` and drop the blocker note from `ROADMAP.md`.
2. **Rotate the hosted DB password** (it appeared once in a CLI transcript on 2026-12-12) and update `.env.supabase.local`.
3. **Phase 03 — Public browsing:** install TanStack Query, lucide, date-fns; feed and detail screens; add the `security definer` like-count view before counts are needed. Do not loosen the likes policy.
4. Phase 03 cleanup from the Phase 02 review (optional, recorded in `docs/phase-2-summary.md`): `AuthShell` `footer` prop, `validateEmail` wrapper, `authRedirectUrl` alias, display-name length cap, extra pgTAP negatives for `anon`/`avatar_url`.

## Blockers / open issues

- **Email delivery:** hosted project returns `429 over_email_send_rate_limit`; AC1 and AC5 stay open until SMTP is configured and one live message of each kind is verified.
- **Security:** rotate the database password (leaked into one terminal transcript, absent from git).
- No Docker: `supabase db reset` / `supabase test db --remote` cannot run; use `npm run test:db`. See ADR 0003.
- No Android SDK or iOS simulator; device checks are Expo Go / web only. Session restore was verified by web reload, not a native relaunch.
- Supabase CLI 2.109.0 uses `--db-url=`; `--remote=` is rejected.
- Demo accounts (`maya@tiptalk.test`, `noah@tiptalk.test`, password `tiptalk-demo`) are live and must be removed/rotated in Phase 07.
- `guide_steps` position uniqueness is immediate; Phase 04 reordering must renumber or defer the constraint.
- Keep `docs/dump.md` untracked.
