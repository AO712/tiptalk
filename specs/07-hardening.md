# Phase 07: Hardening & release

## Goal

Make Tip Talk trustworthy to ship: crash visibility, end-to-end confidence on real screens, accessibility and performance passes, production Supabase hardening, and store-ready builds.

## Coordination

- Depends on: 00, 01, 02, 03, 04, 05, 06
- Surface: `e2e/**`, `src/lib/monitoring/**`, `.github/workflows/**`, `app.json`, `eas.json`, `docs/release.md`
- Complexity: hard
- Review: full

## Requirements

1. **Crash reporting.** Sentry via `@sentry/react-native` (Expo config plugin), `EXPO_PUBLIC_SENTRY_DSN` guarded so development without a DSN still runs; source maps uploaded by EAS. No PII in events.
2. **E2E.** Maestro flows for: browse → detail, sign up/in, publish a Tip, publish a Guide, like, bookmark → Saved, sign out. Flows run against a seeded local/staging backend, never production.
3. **Accessibility.** Every interactive element has a label and a tap target ≥ 44pt; screen-reader pass over feed, detail, and forms; contrast checked for ink/canvas and accent-on-canvas.
4. **Performance.** Measure and record on a mid-range Android device if available: cold start to interactive feed, feed scroll smoothness, detail open time, and form submit latency. Fix regressions above the recorded baseline; if no device is available, record web metrics and say so.
5. **Production Supabase.** RLS audit of every table against the policy inventory, backups enabled, keys restricted, email templates set, rate limits reviewed.
6. **Release.** `eas.json` profiles (development, preview, production), app icons/splash final, versioning strategy, store metadata draft, and a release checklist in `docs/release.md`.
7. **CI.** Add the E2E job on a schedule or on demand (not on every PR), and keep lint/typecheck/export blocking.

## Acceptance criteria

- [ ] A forced test error appears in Sentry with a readable stack trace and no PII.
- [ ] Every Maestro flow passes against a freshly seeded environment.
- [ ] Accessibility labels and 44pt targets are present on all interactive elements in the audited screens.
- [ ] Contrast for ink/canvas and accent usage meets WCAG AA.
- [ ] Performance numbers are recorded in `docs/release.md` with the device/environment named.
- [ ] The RLS audit table lists every table, its policies, and a pass/fail per policy test.
- [ ] EAS produces installable development and preview builds; production profile is documented and gated.
- [ ] `docs/release.md` is complete enough for a second person to cut a build.

## Hardstop / kill criteria

- No Expo/EAS account or store credentials for a build step → stop at that step, record it, and continue with what can be verified.
- A performance regression cannot be attributed without a profiling session → stop and schedule profiling instead of guessing at fixes.
- Any security finding in the RLS audit blocks release until fixed.

## Open questions

- [OPEN: Sentry organization/project and DSN — needed at build start.]
- [OPEN: EAS account and bundle identifiers — needed before builds.]
- [OPEN: store accounts and listing assets — needed before submission.]
- [OPEN: whether to support Expo Go for external testing — proposal: development builds only.]

## Out of scope

- New product features.
- Web deployment.
- Marketing site.
