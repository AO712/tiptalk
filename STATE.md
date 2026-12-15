# State

Last updated: 2026-12-15 · Branch: main (Phase 07 uncommitted; `HEAD` = `origin/main` = `d2ac436`)

## Current state

- **Phases 00–07 are complete.** Phases 05 and 06 are committed and pushed. Phase 07 (Hardening & release) is green across the full gate and awaiting the human's commit/merge.
- **Phase 07 delivered:** Sentry crash reporting (`@sentry/react-native`, DSN-guarded, PII scrubbed in `src/lib/monitoring/scrub.ts`, source maps via `getSentryExpoConfig` + the config plugin), dev-only `[perf]` marks (cold-start-to-feed, detail-open-*, publish/save), an accessibility pass (every pressable named, `hitSlop` 12 / 44pt minimums, accent darkened `#E8590C` → `#C2410C` for WCAG AA), a live RLS audit (`supabase/tests/database/09-rls-audit.test.sql`, 15 assertions → `docs/rls-audit.md`), seven Maestro flows + shared sign-in subflow (`e2e/`), `eas.json` (development/preview/production) with `com.tiptalk.app` identifiers, and `docs/release.md` + `docs/store-listing.md`.
- **Phase 06** (context): self-only Profile tab, initials avatar, join date, counts, inline name editing, My content moved off Create, sign-out clears the session and the TanStack cache (ADR 0007).
- **Phase 05** (context): optimistic likes/bookmarks, Saved tab, Visitor → sign-in pending flow (ADR 0006).
- Expo **58.1.3**, Expo Router **58.1.0**, React Native **0.88.2**, React **19.3.0**.

## Gates at head

- `npm test` → **37 suites · 272 tests**.
- `npm run test:db` → **9 files · 125 assertions** (new `09-rls-audit.test.sql`, 15 assertions).
- `format:check`, `lint`, `typecheck`, `npx expo export --platform web` → pass.
- `npx expo-doctor` → 20/20 once `git` is on `PATH` (in this shell it prints two false failures — `git check-ignore` — because `git` is not on `PATH`; both `.expo/` and `.env.local` are ignored).
- Live web check: feed renders, perf marks fire (`cold-start-to-feed` ≈1.2–2.7s dev, `detail-open-tip` ≈1.4s first / 19ms warm). Web-only `Web ERROR` traces from `react-native-css-interop` on lazy route eval remain (pre-existing, dev-only, UI unaffected).

## In flight

- **Phase 07 is done but uncommitted.** Working tree dirty: new `src/lib/monitoring/**`, `src/lib/a11y/**`, `supabase/tests/database/09-rls-audit.test.sql`, `scripts/rls-audit.mjs`, `e2e/**`, `.github/workflows/e2e.yml`, `eas.json`, `docs/release.md`, `docs/rls-audit.md`, `docs/store-listing.md`, `docs/phase-7-summary.md`; edits to `app.json`, `app/_layout.tsx`, `metro.config.js`, `package.json` + lock, `.env.example`, `tailwind.config.js`, `src/lib/theme.ts`, a11y touch-target edits across button/chip/card/detail/form/auth-link components, and perf instrumentation in feed/detail/editor; docs (`CLAUDE.md`, `ROADMAP.md`, `specs/07-hardening.md`, `STATE.md`).
- `docs/dump.md` stays untracked.
- No dev server or Metro running; `dist/` is a local export, gitignored.

## Next steps

1. **Commit Phase 07** (human's call): stage everything except `docs/dump.md`, phase-scoped message(s), then push `main`.
2. **Unblock the three hardstops, in order of value:** (a) add `EXPO_PUBLIC_SENTRY_DSN`, open Profile in a dev build, tap **Send test error**, confirm the issue has a stack trace and no PII; (b) set EAS env vars and cut development and preview builds — **EAS login and project link are done** (account `ao712`, projectId `9eef060f-…`); (c) install Maestro CLI + `adb`, enable USB debugging on the phone, install a preview build, run `maestro test e2e/flows` against freshly seeded staging.
3. **Device passes:** performance run and screen-reader pass per the procedures in `docs/release.md`.
4. **Production Supabase dashboard steps:** backups, key restriction, SMTP + email templates (also closes Phase 02 AC1/AC5), rate limits.
5. **Rotate the hosted DB password** (leaked 2026-12-12); update `.env.supabase.local`.
6. **Store accounts → submission** using `docs/store-listing.md`; remove/rotate demo accounts and seed data before public launch.

## Blockers / open issues

- **Sentry live event:** pending a DSN (Phase 07 hardstop).
- **Maestro run:** no `adb`, no Maestro CLI, no Android SDK on this machine; a physical phone is available (Phase 07 hardstop).
- **EAS builds/submission:** project linked (`@ao712/tiptalk`, projectId `9eef060f-…`); builds pending env vars + a build run, submission pending store accounts (Phase 07 hardstop).
- **Email delivery:** hosted project returns `429 over_email_send_rate_limit`; Phase 02 AC1/AC5 stay open until SMTP is configured.
- **Security:** rotate the database password (leaked 2026-12-12, absent from git).
- No Docker: use `npm run test:db` (CLI 2.109.0 needs `--db-url=`). No Android SDK / iOS simulator; device checks are Expo Go / web.
- Demo accounts (`maya@tiptalk.test`, `noah@tiptalk.test`, `tiptalk-demo`) live until external testing ends.
- Accepted trade-offs: a failed Guide step re-insert leaves zero Steps for that save (ADR 0005); a Visitor reaching sign-up instead of sign-in drops the pending like/bookmark (ADR 0006); likes received costs one extra read per profile load (ADR 0007).
- Web-only console note: the `TipCard` nested-`<button>` hydration warning was fixed in this phase (card is now a plain view with a full-size "open" `Pressable` overlay; like/save are separate, individually focusable buttons). A `react-native-css-interop` `Web ERROR` trace still prints during dev on lazy route eval; it is pre-existing, web-only, and does not affect the rendered UI.
- Follow-ups deferred from Phase 03: PostgREST embedding for category/author lookups; `limit(21)` to avoid a spurious cursor on an exactly-full final page.
