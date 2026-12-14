# 0008. Crash reporting is DSN-guarded; PII is scrubbed on the device

Status: accepted (2026-12-15)

## Context

Phase 07 adds crash visibility with Sentry. Three constraints shape the choice: development must not depend on a Sentry account, events must never carry personal data (emails, display names, IPs, request bodies, cookies, headers), and source maps must upload during EAS builds so stacks are readable.

## Decision

- **Sentry via `@sentry/react-native`, initialized only when `EXPO_PUBLIC_SENTRY_DSN` is set.** `initMonitoring()` returns without calling `Sentry.init` when the DSN is absent, so local runs and DSN-less builds behave exactly as before. `Sentry.wrap` stays on the root layout regardless, as a harmless error boundary.
- **`sendDefaultPii: false` plus a `beforeSend` scrubber.** `src/lib/monitoring/scrub.ts` drops every user field except the member id (kept for per-account grouping), removes request data/cookies/headers/query strings, redacts emails in messages and exception values, and deletes credential- and name-shaped keys from extra/tags/contexts/breadcrumbs. Unit tests pin each rule so a regression fails the suite.
- **Source maps upload through `getSentryExpoConfig` in `metro.config.js`** and the `@sentry/react-native/expo` config plugin (organization/project slugs `tiptalk`). Debug IDs attach during native builds; `SENTRY_AUTH_TOKEN` is a build-time secret.
- **A `captureTestError` hook** powers the release-checklist verification: a deliberate error with a readable stack must appear in Sentry with no PII before shipping. It is exposed on the Profile screen only in `__DEV__` and only when a DSN is configured.

Rejected: always-on Sentry (breaks the "development needs no account" rule), a shared event-scrubbing middleware (overkill for a single app), and disabling the scrubber in development (PII policy should not vary by environment).

## Consequences

+ Development and CI never need a Sentry account or key.
+ The PII boundary lives in one tested module, not in ad-hoc `beforeSend` logic scattered across the app.
+ The live-event verification is a single, repeatable step in `docs/release.md`.
- Crash visibility is zero until a DSN is supplied — the release checklist makes that an explicit, non-skippable step.
- The scrubber is conservative: safe context keys are dropped alongside sensitive ones if they share a name. Accepted for the MVP; revisit only if a real debugging need conflicts.
