# State

Last updated: 2026-12-11 · Branch: main

## Current state

- **Phase 00 and Phase 01 are complete and committed** on `main` (no remote configured).
  - Phase 00: Expo SDK 58 foundation, NativeWind, lint/typecheck/CI, web export — `e60558d`, review in `6ee87f7`.
  - Phase 01: schema, RLS, explicit grants, seed, generated types, 85 pgTAP assertions — `c8d97f5`, review fixes `49b8500` and `4230e7d`.
- Hosted Supabase `vjltybfxbijadiayobtg` (Postgres 17.12) is provisioned; migrations through `20261211090300_review_hardening.sql` are applied.
- `npm run test:db` → 5 files · 85 passed · 0 failed. `format:check`, `lint`, `typecheck`, `expo-doctor` (20/20), and `expo export --platform web` all pass.
- Anon REST probe: public reads 200; likes/bookmarks reads and every write 401 `42501`.
- Types in `src/types/database.ts` are generated and wired into `getSupabase(): SupabaseClient<Database>`.
- Docs current: `docs/supabase.md`, `docs/phase-1-summary.md`, `docs/adr/0001–0003`, spec/ROADMAP statuses.

## In flight

- Nothing. ADR 0003 and this STATE.md are staged for the close-out commit.

## Next steps

1. Commit `docs/adr/0003-hosted-supabase-dockerless-tests.md` and `STATE.md` (`docs(phase-01): record hosted-backend ADR and handoff`).
2. Start **Phase 02 (Authentication)** with `/ps-build`; resolve its open question first (email/password vs magic link vs OAuth).
3. Decide Phase 03 feed wiring: add the `security definer` like-count view before the feed needs counts.
4. Keep `docs/dump.md` untracked (scratch).

## Blockers / open issues

- No Docker: `supabase db reset` / `supabase test db --remote` cannot run; use `npm run test:db`. See ADR 0003.
- No Android SDK or iOS simulator; device checks are Expo Go / web only.
- Auth email sends hit the project rate limit during probing (`429 over_email_send_rate_limit`); end-to-end sign-up is not yet exercised.
- Demo accounts (`maya@tiptalk.test`, `noah@tiptalk.test`, password `tiptalk-demo`) are live and must be removed/rotated in Phase 07.
- `guide_steps` position uniqueness is immediate; Phase 04 reordering must renumber or defer the constraint.
- `tip_likes`/`bookmarks` are private; public counts need a definer view (Phase 03).
