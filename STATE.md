# State

Last updated: 2026-12-15 · Branch: main (HEAD `8de4fe6` = `origin/main`; Phase 06 uncommitted)

## Current state

- **Phases 00–06 are complete.** Phase 05 is committed and pushed (`91aad00` feature, `8de4fe6` docs). Phase 06 (Profile & my content) is green across the full gate and awaiting the human's commit/merge.
- **Phase 06 shipped:** a self-only Profile tab (4th tab) with an initials avatar, join date, published-item and likes-received counts, inline display-name editing (optimistic + rollback), the My content list moved off Create with edit/delete, and sign-out that confirms, clears the session **and the TanStack cache**, and lands on the public feed. Visitors see a sign-in gate and no profile reads. Likes received is an on-read aggregate over `tip_like_counts` — no migration (ADR 0007).
- **Detour shipped:** the app already opens on the public feed as a Visitor; the sign-in screen now also has a "Continue as a guest" button that returns to the public route (or the item that asked for sign-in).
- **Phase 05** (context): optimistic likes/bookmarks, Saved tab, Visitor → sign-in pending flow (ADR 0006).
- Expo **58.1.3**, Expo Router **58.1.0**, React Native **0.88.2**, React **19.3.0**.

## Gates at head

- `npm test` → **33 suites · 239 tests**.
- `npm run test:db` → **8 files · 110 assertions** (unchanged; Phase 06 touched no schema).
- `format:check`, `lint`, `typecheck`, `expo export --platform web` → pass.
- Live web check: `/` renders the public feed signed out; sign-in shows "Continue as a guest"; the Profile tab appears for Visitors as a gate.

## In flight

- **Phase 06 is done but uncommitted.** Working tree dirty: new `src/features/profile/**`, `app/(tabs)/profile/index.tsx`, `src/features/editor/__tests__/my-content-list-test.tsx`, `docs/adr/0007-profile-stats-and-signout.md`; edits to `app/(auth)/sign-in.tsx`, `app/(tabs)/_layout.tsx`, `src/features/auth/auth-provider.tsx`, `src/features/editor/create-screen.tsx`, `src/features/feed/feed-screen.tsx`, `src/features/tips/queries.ts`, their tests, and docs (`CLAUDE.md`, `ROADMAP.md`, `specs/06-profile.md`, `STATE.md`).
- `docs/dump.md` stays untracked.
- No dev server or Metro running; `dist/` is a local export, gitignored.

## Next steps

1. **Commit Phase 06** (human's call): stage everything except `docs/dump.md`, phase-scoped message(s), then push `main`.
2. **Phase 07 — Hardening & release** (`specs/07-hardening.md`), post-MVP: observability, E2E, store readiness, performance.
3. **Close AC1/AC5 from Phase 02:** configure SMTP in Supabase, add `emailRedirectTo` to sign-up, verify one live sign-up and one reset.
4. **Rotate the hosted DB password** (leaked into a 2026-12-12 transcript); update `.env.supabase.local` afterwards.

## Blockers / open issues

- **Email delivery:** hosted project returns `429 over_email_send_rate_limit`; Phase 02 AC1/AC5 stay open until SMTP is configured.
- **Security:** rotate the database password (leaked 2026-12-12, absent from git).
- No Docker: use `npm run test:db` (CLI 2.109.0 needs `--db-url=`). No Android SDK / iOS simulator; device checks are Expo Go / web.
- Demo accounts (`maya@tiptalk.test`, `noah@tiptalk.test`, `tiptalk-demo`) live until Phase 07.
- Accepted trade-offs: a failed Guide step re-insert leaves zero Steps for that save (ADR 0005); a Visitor reaching sign-up instead of sign-in drops the pending like/bookmark (ADR 0006); likes received costs one extra read per profile load (ADR 0007).
- Web-only console warning: `TipCard` nests pressable controls inside the card's Pressable, so React DOM reports a nested `<button>` hydration warning. It does not affect behavior; fix in Phase 07 if the web surface matters.
- Follow-ups deferred from Phase 03: PostgREST embedding for category/author lookups; `limit(21)` to avoid a spurious cursor on an exactly-full final page.
