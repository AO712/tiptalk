# Release guide

How to build, verify, and ship Tip Talk. Written so a second person can cut a
build without asking the original author. Everything below assumes the repo is
at a green `main` (`format:check`, `lint`, `typecheck`, `npm test`, `npm run
test:db`, `expo export --platform web`).

## Status at 2026-12-15

| Area | State |
| --- | --- |
| Crash reporting code | Guarded, tested, wired into the root layout |
| A live Sentry event | **Pending a DSN** (add `EXPO_PUBLIC_SENTRY_DSN`) |
| EAS project / builds | Project linked (`@ao712/tiptalk`); **builds pending env vars + a run** |
| Maestro flows | Written; **run pending** on a device with a preview build |
| Accessibility pass | Done for feed, detail, forms, profile; labels + 44pt targets tested |
| Contrast | Done; palette meets WCAG AA (accent darkened to `#C2410C`) |
| RLS audit | Done against the hosted database — see `docs/rls-audit.md` |
| Backups, keys, SMTP, rate limits | **Dashboard steps, pending** |
| Store submission | **Blocked on store accounts** (hardstop) |

## Versioning

- `expo.version` in `app.json` is the user-facing version (`1.0.0`). Bump it by
  hand for a store release.
- `eas.json` sets `cli.appVersionSource: "remote"`, so EAS owns `buildNumber`
  (iOS) and `versionCode` (Android) and increments them per build. Do not edit
  those fields locally.
- Every production build is built from a tagged commit on `main`. Tag with the
  same version, e.g. `v1.0.0`.

## One-time setup

1. **Expo account and project** — done (account `ao712`, project `@ao712/tiptalk`,
   projectId `9eef060f-d0f2-4f02-a2f3-65a618f93f49` already written to `app.json`).
   Bundle IDs are `com.tiptalk.app` for both platforms. To relink on another
   machine:
   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest init    # writes expo.extra.eas.projectId into app.json
   ```
2. **EAS environment variables** (Project → Environment variables). Create the
   same set for `development`, `preview`, and `production`:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - `EXPO_PUBLIC_SENTRY_DSN` (optional; omit to ship with monitoring off)
   - `SENTRY_AUTH_TOKEN` — visibility **sensitive** (not secret: local uploads
     need to read it), so source maps upload during builds.
3. **Sentry project** named `tiptalk` under the `tiptalk` organization. The
   config plugin in `app.json` already names both. If you use different slugs,
   change them there in the same commit as the DSN.

## Sentry verification

1. Set `EXPO_PUBLIC_SENTRY_DSN` in `.env.local` and restart Metro.
2. Open **Profile** in a development build. A **Send test error** control appears
   only when a DSN is configured and `__DEV__` is true.
3. Tap it. The issue **“Tip Talk monitoring check”** must appear in Sentry with
   a readable stack trace and no email, display name, IP address, request body,
   cookie, or header. The scrubber is `src/lib/monitoring/scrub.ts`; its unit
   tests pin the redaction rules.
4. Record the event link in the release ticket, then remove the DSN from
   `.env.local` if you do not want local test noise.

Source maps upload automatically during native builds through
`@sentry/react-native/expo` plus the Metro serializer. Debug IDs require the
`getSentryExpoConfig` wrapper in `metro.config.js` — already in place.

## Builds

```bash
npx eas-cli@latest build --profile development --platform android
npx eas-cli@latest build --profile preview --platform android
npx eas-cli@latest build --profile production --platform all
```

| Profile | Use | Distribution |
| --- | --- | --- |
| `development` | Expo dev client, day-to-day work | Internal (APK on Android) |
| `preview` | Testers and Maestro flows, production-like | Internal (APK on Android) |
| `production` | Store submission | Store binaries |

EAS Build on this machine is untested until `eas init` runs; treat the first
build as a smoke test and record its URL here.

## Store submission

1. Android: Google Play Console → create the app, upload the `.aab` from the
   production build, complete the data-safety form (no location, no contacts,
   account email handled by Supabase), content rating, and the listing from
   `docs/store-listing.md`.
2. iOS: App Store Connect → create the app with bundle ID `com.tiptalk.app`,
   upload via `eas submit --profile production`, complete App Privacy (email +
   crash data), and attach the same listing copy.
3. Both stores require the accounts first. Until then, the production profile is
   documented and gated; do not run `eas submit`.

**Gating rule:** production builds and submissions happen only from a tagged
green `main`, after the checklist below, with the database password rotated and
backups confirmed.

## Production Supabase checklist

Run `npm run test:db` against the production project and confirm:

- [ ] RLS audit passes (`09-rls-audit.test.sql`, 9 files total).
- [ ] **Backups:** Database → Backups enabled; retention noted here: ____.
- [ ] **Keys:** only the publishable/anon key is in the client; database password
      rotated after the 2026-12-12 exposure and stored in the password manager.
- [ ] **Email templates:** confirmation and recovery copy set, `Site URL` and
      redirect allow-list include `tiptalk://` (and the web origin if used).
- [ ] **SMTP:** custom sender configured; one live confirmation and one live
      recovery message verified (closes Phase 02 AC1/AC5).
- [ ] **Rate limits:** email sends, sign-ins, and token refreshes reviewed for
      launch size.
- [ ] Demo accounts (`maya@tiptalk.test`, `noah@tiptalk.test`) are removed or
      their passwords rotated before public launch; seed data cleared.

## Performance

The app logs dev-only measures to Metro (`[perf] name Nms`):

| Measure | Where it fires |
| --- | --- |
| `cold-start-to-feed` | First feed page rendered, measured from process start |
| `detail-open-tip` / `detail-open-guide` | Detail data ready after mount |
| `publish` / `save-changes` | Authoring mutation settled |

`src/lib/monitoring/performance.ts` owns the timing; `npm start` + a development
build shows the lines in the Metro console.

### Recorded baseline — web, dev server

Environment: Windows 11 desktop, Chromium (OpenCode browser), Expo development
server and Metro on the same machine, hosted Supabase, 2026-12-15. **Dev builds
are not a release baseline**; use the numbers only to spot gross regressions.

| Metric | Value | Note |
| --- | --- | --- |
| Navigation → DOMContentLoaded | 5,050 ms | First load, Metro dev bundle (~9 MB of dev chunks) |
| Navigation → first feed response | 10,196 ms | Includes dev SSR + lazy route chunk |
| Feed request (20 tips) | 652 ms | Remote Supabase region |
| Categories request | 586 ms | Remote Supabase region |
| Detail open, first time | 6,369 ms | Lazy route chunk compile in dev |
| Detail open, warm | 257–282 ms | Cached chunk + query |
| Feed scroll smoothness | not measurable | Background-tab rAF throttling in the harness; use the device procedure |

### Device procedure (mid-range Android, pending)

1. Install a **preview** build (`npx eas-cli@latest build --profile preview --platform android`).
2. Start Metro (`npx expo start`) and open the app; watch the console.
3. Cold start: force-stop the app, start it, open Home. Read
   `cold-start-to-feed`.
4. Detail: open three cards; read each `detail-open-*`.
5. Publish: create one Tip; read `publish`.
6. Scroll: use the Android GPU profiler or `adb shell dumpsys gfxinfo com.tiptalk.app`
   before and after a 10-second scroll; record janky frames.
7. Fill the table above with real values, naming the device and OS build.

If a number regresses, profile before changing code; do not optimise by guess.

## Accessibility

- Labels and 44pt tap targets are unit-tested for the button primitives, chips,
  cards, and the authoring form (`src/lib/a11y/__tests__/ui-a11y-test.tsx`).
- The palette test pins WCAG AA contrast (`contrast-test.ts`). Accent is
  `#C2410C`; white-on-accent, accent-on-canvas, and danger colour all pass 4.5:1.
- Manual screen-reader pass (VoiceOver/TalkBack) over feed, detail, sign-in,
  sign-up, create, and profile is still pending on the device.
- The `TipCard` like/save controls are **not** nested inside the card's pressable:
  the card is a plain view with a full-size `Pressable` overlay for "open", so
  the like/save buttons stay individually focusable on iOS/Android and the
  earlier nested-`<button>` web hydration warning is gone.

## Release checklist

- [ ] `main` is green and tagged.
- [ ] `docs/rls-audit.md` regenerated after the last migration.
- [ ] Database password rotated; keys restricted; backups confirmed.
- [ ] SMTP configured and email templates verified.
- [ ] Sentry DSN set for the environment; test event has a readable stack and no
      PII.
- [ ] Maestro flows pass against freshly seeded staging (`e2e/README.md`).
- [ ] Device performance numbers recorded above.
- [ ] Screen-reader pass recorded.
- [ ] Store listing copy and screenshots from `docs/store-listing.md`.
- [ ] Production build from the tagged commit; install it once and sign in.
- [ ] Submit (only after store accounts exist).

## Known blockers

- No Sentry DSN, EAS project, or store accounts yet; the three hardstop items in
  `specs/07-hardening.md`.
- Email delivery returns `429 over_email_send_rate_limit` until SMTP is set, so
  sign-up confirmation and password reset cannot be verified end-to-end.
- Maestro is installed per machine; the Windows CLI needs `adb` and a physical
  device. The flows are committed and documented but not yet run here.
