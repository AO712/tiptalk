# State

Last updated: 2026-12-13 · Branch: main (HEAD `3983fe7` = `origin/main`; Phase 05 uncommitted)

## Current state

- **Phases 00–05 are complete.** Phase 04 is committed and pushed (`2be38ec` deps, `e9ad56c` feature, `3983fe7` docs). Phase 05 (likes & bookmarks) is green across the full gate and awaiting the human's commit/merge.
- **Phase 05 shipped:** optimistic like/unlike and bookmark/unbookmark on feed cards, Saved cards, and detail; a Saved tab (newest saved first, empty state, unsave removes immediately); a signed-out tap routes to sign-in and auto-completes the action on the item. One source of truth: `useMyLikes`/`useMyBookmarks` "mine" sets + optimistic ±1 on counts, reconciled by invalidation (see ADR 0006). No database change — the likes/bookmarks schema, PK uniqueness, and RLS already existed.
- **Phase 04 shipped** (context): Tip/Guide authoring, Zod validation, Steps editor, immediate publish, My content, author-only edit/delete (ADR 0005).
- Expo **58.1.3**, Expo Router **58.1.0**, React Native **0.88.2**, React **19.3.0**.

## Gates at head

- `npm test` → **28 suites · 213 tests**.
- `npm run test:db` → **8 files · 110 assertions** (unchanged; Phase 05 touched no schema).
- `format:check`, `lint`, `typecheck`, `expo export --platform web` → pass.

## In flight

- **Phase 05 is done but uncommitted.** Working tree dirty: new `src/features/likes/**`, `src/features/bookmarks/**`, `src/features/engagement/**`; edits to `src/features/feed/**` (tip-card, engagement-card, feed-screen, saved-screen + tests), `src/features/tips/tip-detail-screen.tsx` and its test, plus docs (`CLAUDE.md`, `ROADMAP.md`, `specs/05-engagement.md`, `docs/adr/0006-*.md`, `STATE.md`).
- `docs/dump.md` stays untracked.
- No dev server or Metro running; `dist/` is a local export, gitignored.

## Next steps

1. **Commit Phase 05** (human's call): stage everything except `docs/dump.md`, phase-scoped message(s), then push `main`.
2. **Phase 06 — Profile & my content** (`specs/06-profile.md`), unblocked by Phase 04/05.
3. **Close AC1/AC5 from Phase 02:** configure SMTP in Supabase, add `emailRedirectTo` to sign-up, verify one live sign-up and one reset.
4. **Rotate the hosted DB password** (leaked into a 2026-12-12 transcript); update `.env.supabase.local` afterwards.

## Blockers / open issues

- **Email delivery:** hosted project returns `429 over_email_send_rate_limit`; Phase 02 AC1/AC5 stay open until SMTP is configured.
- **Security:** rotate the database password (leaked 2026-12-12, absent from git).
- No Docker: use `npm run test:db` (CLI 2.109.0 needs `--db-url=`). No Android SDK / iOS simulator; device checks are Expo Go / web.
- Demo accounts (`maya@tiptalk.test`, `noah@tiptalk.test`, `tiptalk-demo`) live until Phase 07.
- Accepted trade-offs: a failed Guide step re-insert leaves zero Steps for that save (ADR 0005); a Visitor reaching sign-up instead of sign-in drops the pending like/bookmark (ADR 0006).
- Follow-ups deferred from Phase 03: PostgREST embedding for category/author lookups; `limit(21)` to avoid a spurious cursor on an exactly-full final page.
