# Phase 07 — Hardening & release

Closed 2026-12-15. Post-MVP phase; the product itself shipped with Phase 06.

## What was built

| Area | Delivered |
| --- | --- |
| Crash reporting | `@sentry/react-native` via the Expo config plugin, initialized only when `EXPO_PUBLIC_SENTRY_DSN` is set (`src/lib/monitoring`), PII scrubbed in `beforeSend`, source maps wired through `getSentryExpoConfig` |
| Performance | Dev-only `[perf]` marks: cold start → first feed, detail ready, publish/save settled |
| Accessibility | Every pressable named; `hitSlop` 12 and 44pt minimums on button primitives, chips, cards, detail actions, auth links; `TipCard` like/save moved out of the card pressable via an overlay so they stay individually focusable; accent darkened `#E8590C` → `#C2410C` to clear WCAG AA |
| RLS audit | `supabase/tests/database/09-rls-audit.test.sql` (15 assertions) + `scripts/rls-audit.mjs` → `docs/rls-audit.md` |
| E2E | Seven Maestro flows + shared sign-in subflow, `e2e/README.md` |
| CI | `.github/workflows/e2e.yml` on demand and weekly, off by default until the staging secrets exist |
| Release | `eas.json` (development/preview/production), `com.tiptalk.app` identifiers, `docs/release.md`, `docs/store-listing.md` |

## Gates at close

- `npm test` → **37 suites · 272 tests**
- `npm run test:db` → **9 files · 125 assertions**
- `format:check`, `lint`, `typecheck`, `npx expo export --platform web`, `npx expo-doctor` (20/20 with `git` on `PATH`) → pass

## Acceptance criteria

| AC | State |
| --- | --- |
| Forced test error in Sentry, readable stack, no PII | Code + scrubber tests done; **live event pending a DSN** (hardstop) |
| Every Maestro flow passes on a seeded environment | Flows written and documented; **not executed** — no `adb`, no Maestro CLI, no Android SDK on this machine (hardstop) |
| Labels and 44pt targets on all interactive elements | Met in the audited screens, pinned by `src/lib/a11y/__tests__/ui-a11y-test.tsx`; manual screen-reader pass still pending on a device |
| Contrast meets WCAG AA | Met, pinned by `contrast-test.ts` |
| Performance numbers recorded with device/environment named | Web/dev-server numbers recorded and labelled as web; **device procedure documented and pending** |
| RLS audit lists every table, policies, pass/fail per test | Met, `docs/rls-audit.md` |
| EAS produces development and preview builds; production documented and gated | Profiles and docs done; **no build run** — `eas login` / `eas init` are the human's (hardstop) |
| `docs/release.md` complete enough for a second person | Met |

## Deviations

- **Accent colour changed** from `#E8590C` to `#C2410C`. White-on-accent was ≈3.35:1, below the 4.5:1 AA floor; the new pair is ≈5.18:1 and accent-on-canvas ≈4.85:1. `tailwind.config.js` and `src/lib/theme.ts` stay in step, and `contrast-test.ts` fails if either drifts.
- **The RLS audit is one pgTAP file with per-table counts** rather than a dynamic inventory comparison: pgTAP's `results_eq` cannot compare `name` against `text` on this project's collation, so each table's policy count is asserted individually.
- **`expo-doctor` reports two false failures in this shell** because `git` is not on `PATH`; with `C:\Program Files\Git\cmd` prepended it passes 20/20. CI is unaffected.
- **`@sentry/.*` added to Jest's `transformIgnorePatterns`** — the SDK ships ESM and broke the profile suite until transformed.
- **Review-pass fixes after the panel:** the PII scrubber now also drops `name`/`display_name` keys and `request.query_string` (it had let both through); the contrast test reads the palette from `theme.ts` and `tailwind.config.js` instead of hardcoding it and asserts the two mirrors agree; the Maestro sign-up flow uses `${MAESTRO_EMAIL}` instead of an unevaluated `${Date.now()}`; the browse-detail flow asserts `.*Cooking.*` because the detail renders one `Cooking · 3 days ago` node; and `docs/release.md` commands use `npx eas-cli@latest`, not `bunx`.

## Carried out of this phase

- Add `EXPO_PUBLIC_SENTRY_DSN`, open Profile in a dev build, tap **Send test error**, confirm the issue has a stack trace and no PII, and record the link.
- Install Maestro CLI + `adb`, enable USB debugging on the phone, install a preview build, run `maestro test e2e/flows` against freshly seeded staging.
- `eas login`, `eas init`, then produce development and preview builds.
- Device performance run following the procedure in `docs/release.md`.
- Manual screen-reader pass over feed, detail, sign-in, sign-up, create, profile.
- Dashboard steps: backups, key restriction, SMTP, email templates, rate limits (also closes Phase 02 AC1/AC5).
- Rotate the hosted database password (carried from Phase 02).
- Store accounts, then submission using `docs/store-listing.md`.
