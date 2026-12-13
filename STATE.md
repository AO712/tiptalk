# State

Last updated: 2026-12-13 · Branch: main (HEAD `d9ed61a` = `origin/main`; Phase 04 uncommitted)

## Current state

- **Phases 00–04 are complete.** Phase 02 closed with two acceptance criteria open as external blockers. Phase 03 shipped feed + detail. Phase 04 (authoring) is green across the full gate and awaiting the human's commit/merge.
- **Phase 04 shipped:** Tip/Guide authoring via the Create tab — kind toggle, Category picker, Zod validation (title 3–80, Tip body 10–500, Guide intro 10–600, step 3–280, 1–20 steps), ordered Steps editor (add/remove/up/down), immediate publish (no drafts), My content list with edit/delete, author-only edit/delete on the detail screen with confirmation, dirty-form guard via `usePreventRemove`, retry on failure, duplicate-submit guard. Guide Steps are saved by delete-then-insert at positions `1..n` (see ADR 0005). RLS already enforced authoring; `08-authoring.test.sql` proves it. No images, no DB migration this phase.
- New packages: `react-hook-form` 7.93.0, `@hookform/resolvers` 7.0.16, `zod` 4.6.7.
- Expo **58.1.3**, Expo Router **58.1.0**, React Native **0.88.2**, React **19.3.0**.

## Gates at head

- `npm test` → **21 suites · 175 tests**.
- `npm run test:db` → **8 files · 110 assertions**.
- `format:check`, `lint`, `typecheck`, `expo export --platform web` → pass.
- Review panel for Phase 04: inline (all five fresh-context judges errored on the free usage limit); four bars run inline — no must-fix findings.

## In flight

- **Phase 04 is done but uncommitted.** Working tree dirty: `app/(tabs)/create/**`, `app/tip/edit/[id].tsx`, `src/features/editor/**`, edits to `app/(tabs)/_layout.tsx`, `jest.setup.ts`, `src/components/ui/{button,text-button}.tsx`, `src/features/tips/**`, `supabase/tests/database/08-authoring.test.sql`, `package.json`/lock, plus docs (`CLAUDE.md`, `ROADMAP.md`, `specs/04-authoring.md`, `docs/adr/0005-*.md`, `STATE.md`).
- `docs/dump.md` stays untracked.
- No dev server or Metro running; `dist/` is a local export, gitignored.

## Next steps

1. **Commit Phase 04** (human's call): stage everything except `docs/dump.md`, using a phase-scoped message, then push `main`.
2. **Phase 05 — Likes & bookmarks** (`specs/05-engagement.md`), which Phase 04 unblocked (the like/save buttons on detail already exist and gate on session).
3. **Close AC1/AC5 from Phase 02:** configure SMTP in Supabase, add `emailRedirectTo` to sign-up, verify one live sign-up and one reset.
4. **Rotate the hosted DB password** (leaked into a 2026-12-12 transcript); update `.env.supabase.local` afterwards.

## Blockers / open issues

- **Email delivery:** hosted project returns `429 over_email_send_rate_limit`; Phase 02 AC1/AC5 stay open until SMTP is configured.
- **Security:** rotate the database password (leaked 2026-12-12, absent from git).
- No Docker: use `npm run test:db` (CLI 2.109.0 needs `--db-url=`). No Android SDK / iOS simulator; device checks are Expo Go / web.
- Demo accounts (`maya@tiptalk.test`, `noah@tiptalk.test`, `tiptalk-demo`) live until Phase 07.
- Accepted trade-off (ADR 0005): a failed Guide step re-insert after delete leaves zero Steps for that save; the author retries.
- Follow-ups deferred from Phase 03: PostgREST embedding for category/author lookups; `limit(21)` to avoid a spurious cursor on an exactly-full final page.
