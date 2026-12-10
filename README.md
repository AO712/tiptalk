# Tip Talk

> Small tips. Big difference.

A community mobile app for sharing practical tips and step-by-step guides. Anyone can browse; publishing, liking, and bookmarking require an account. Built with Expo + React Native and backed by Supabase.

## Prerequisites

- Node.js 20+ (22 recommended)
- npm (the repo commits `package-lock.json`)
- Expo Go on a device, or a development build, for native verification

## Setup

```bash
npm install
cp .env.example .env.local   # optional for Phase 0; required once Supabase is used
```

Fill `.env.local` with your Supabase project URL and anon key. Without them the app still boots — only code that calls Supabase throws, with a readable message. See [docs/supabase.md](./docs/supabase.md).

## Run

```bash
npm start          # Metro dev server (press w for web, a for Android)
npm run web        # start in the browser
npm run android    # start on an Android device/emulator
npm run ios        # start on an iOS simulator (macOS only)
```

## Checks

```bash
npm run lint           # ESLint, zero warnings allowed
npm run typecheck      # tsc --noEmit (strict)
npm run format:check   # Prettier check
npm run format         # Prettier write
npx expo-doctor        # dependency/config health
npx expo export --platform web   # bundle smoke test
```

CI runs lint, typecheck, `expo-doctor`, and the web export on every push and pull request to `main`.

## Structure

```
app/                    routes only — thin screens
src/
  components/ui/        shared primitives (Screen, AppText…)
  features/<feature>/   components, hooks, data access, types per feature
  lib/                  infrastructure (Supabase client, cn helper)
  config/               typed environment access
specs/                  phase contracts (pstack)
docs/                   ADRs, Supabase notes, phase summaries
```

Conventions — styling tokens, dependency policy, security rules — live in [CLAUDE.md](./CLAUDE.md). This project uses pstack: read [ROADMAP.md](./ROADMAP.md) and the active spec before building, and start sessions with `/ps-resume`.

## Supabase

Project creation, environment keys, local CLI usage, and the RLS rule are documented in [docs/supabase.md](./docs/supabase.md). The client scaffold lives in `src/lib/supabase/client.ts`; schema and policies arrive in Phase 01.

## License

MIT — see [LICENSE](./LICENSE).
