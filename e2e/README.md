# End-to-end flows (Maestro)

Maestro drives the installed app on a real Android device or emulator. Flows
target **staging only** — the seeded hosted project — never production.

## What the flows cover

| Flow | Path |
| --- | --- |
| `01-browse-detail` | Public feed → open a Tip → back |
| `02-sign-up` | Sign-in → create an account → confirmation screen |
| `03-sign-in` | Seeded demo Member → Profile |
| `04-publish-tip` | Sign in → Create → publish a Tip → detail |
| `05-publish-guide` | Sign in → Create → Guide with two Steps → detail |
| `06-like` | Sign in → like and unlike a card |
| `07-bookmark-saved` | Sign in → save a Tip → find it in Saved → unsave |
| `08-sign-out` | Sign in → Profile → confirm sign-out → public feed |

`shared/sign-in.yaml` signs in as `maya@tiptalk.test` / `tiptalk-demo`. Both demo
accounts and their posts come from `supabase/seed.sql`; the demo accounts are
removed in Phase 07 of the product roadmap only after external testing ends.

## Prerequisites

- Java 17+ (`JAVA_HOME` set).
- Maestro CLI. On Windows: download `maestro.zip` from the
  [releases page](https://github.com/mobile-dev-inc/maestro/releases), extract
  to e.g. `C:\maestro`, add `C:\maestro\bin` to `PATH`.
- `adb` (Android platform-tools) on `PATH` and one device visible in
  `adb devices`.
- A **preview** build installed (`eas build --profile preview --platform android`).
  Do not use a development build for these flows: the Expo dev-client launcher
  intercepts `launchApp`.
- The app build must point at the seeded staging project, and no `EXPO_PUBLIC_SENTRY_DSN`
  is needed for the flows.

## Seed, then run

```bash
# 1. Seed the environment the installed build talks to.
npm run db:seed

# 2. Run every flow, in order.
maestro test e2e/flows

# One flow, with a report:
maestro test e2e/flows/04-publish-tip.yaml --format junit --output e2e-report.xml
```

The sign-up flow (`02-sign-up.yaml`) reads the address from `MAESTRO_EMAIL` —
set it to a fresh address each run (a new sign-up reusing one fails on the
unique email constraint):

```bash
maestro test --env MAESTRO_EMAIL=visitor-$(date +%s)@tiptalk.test e2e/flows/02-sign-up.yaml
```

`launchApp: clearState: true` resets the session at the start of each flow, so
runs do not depend on the previous one. The publish flows create posts with
fixed titles ("Maestro espresso tip", "Maestro guide to crisp toast"); delete
them before a demo or re-seed a fresh database.

## CI

`.github/workflows/e2e.yml` runs on demand and weekly (not on every push). It
needs:

| Kind | Name | Value |
| --- | --- | --- |
| Variable | `E2E_ENABLED` | `true` to enable the job |
| Secret | `E2E_SUPABASE_DB_URL` | staging database connection string |
| Secret | `E2E_APK_URL` | signed preview APK download URL |

Without those, the job is skipped rather than failing. The workflow seeds the
database, installs the APK on an API 34 emulator, and runs `maestro test`.

## Not covered yet

- Confirming a sign-up email (hosted SMTP is not configured; Phase 02 AC1).
- Password reset end-to-end (same email dependency).
- Offline and error-state flows.
