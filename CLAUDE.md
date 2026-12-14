# CLAUDE.md

Project conventions for Tip Talk. Read this before touching code. (OpenCode loads `AGENTS.md`, which bridges here.)

## What this is

A community mobile app for sharing practical Tips and Guides. Public browsing; Member-only publishing, likes, and bookmarks. See [PRODUCT.md](./PRODUCT.md) and [CONTEXT.md](./CONTEXT.md) for the domain language.

## Stack (as installed)

| Area | Choice |
|---|---|
| Runtime | Expo SDK **58.1.2**, React Native **0.88.2**, React **19.3.0** |
| Language | TypeScript **6.0**, `strict: true` (path alias `@/*` → `src/*`) |
| Navigation | Expo Router (`app/`, typed routes) |
| Styling | NativeWind **4.2.7** + Tailwind tokens in `tailwind.config.js` |
| Backend | Supabase (`@supabase/supabase-js`), hosted Postgres 17, public key only, RLS on every table, generated types |
| Server state | TanStack Query — installed in Phase 03 |
| Forms / validation | React Hook Form + Zod — installed in Phase 04 |
| Icons | lucide-react-native (+ react-native-svg) — installed in Phase 03 |
| Tests | pgTAP policy tests for the database (`npm run test:db`, Dockerless); Jest + React Native Testing Library from **Phase 02** |
| E2E | Maestro — **Phase 07** (`e2e/`): seven flows + shared sign-in, run on demand / weekly in `.github/workflows/e2e.yml`; off by default until staging secrets exist |
| Monitoring | Sentry — **Phase 07**: `@sentry/react-native`, DSN-guarded (`EXPO_PUBLIC_SENTRY_DSN`), PII scrubbed in `src/lib/monitoring/scrub.ts` |
| CI | GitHub Actions (lint, typecheck, expo-doctor, web export) |

## Layout

```
app/                    # routes only — thin screens, no business logic
src/
  components/ui/        # shared presentational primitives (variant props, className)
  features/<feature>/   # feature modules: components, hooks, data access, types
  lib/                  # infrastructure: Supabase client, monitoring
  config/               # typed config/env accessors
assets/                 # icons, images
docs/                   # dump, ADRs, summaries
specs/                  # phase contracts
supabase/               # migrations, seed.sql, pgTAP tests
src/types/database.ts   # generated from the live DB — do not hand-edit
```

Rules: routes in `app/` compose features; features never import from `app/`; no barrel-file sprawl; a feature owns its own data access.

## Commands

```bash
npm install                 # dependencies
npx expo start              # dev server (--web for browser)
npx expo install <pkg>      # ALWAYS for Expo-native packages
npx tsc --noEmit            # typecheck
npm run lint                # ESLint
npm run format              # Prettier write
npm run format:check        # Prettier check
npx expo-doctor             # dependency/config health
npx expo export --platform web   # bundle smoke test (CI uses this)

npm test                    # Jest + React Native Testing Library
npm run test:db             # pgTAP policy tests (hosted DB, no Docker)
npm run db:types            # regenerate src/types/database.ts
npm run db:seed             # re-apply supabase/seed.sql (idempotent)
npx supabase db push --include-seed --db-url="$SUPABASE_DB_URL" --yes  # migrate hosted DB
```

Git is installed at `C:\Program Files\Git\cmd` on this machine; add it to PATH if a shell can't find `git`. Docker is unavailable, so Supabase commands target the hosted project and pgTAP runs through `npm run test:db`. No Android SDK or iOS simulator is available here — verify with Metro/web export and Expo Go when a device is at hand.

## Conventions

- **TypeScript strict.** No `any`; prefer `unknown` + narrowing. Types live next to the code that owns them.
- **Styling is NativeWind only.** No `StyleSheet` for new UI. Use semantic tokens: `bg-canvas`, `bg-surface`, `text-ink`, `text-ink-muted`, `bg-accent`, `text-accent`, `border-border`. Define variants on primitives in `src/components/ui`; screens never hand-roll buttons.
- **Palette:** warm off-white canvas, near-black ink, selective orange accent. Tokens live in `tailwind.config.js`, not inline hexes. Splash and adaptive-icon backgrounds match the canvas. Accent is **`#C2410C`** — the darker orange that clears WCAG AA for white-on-accent and accent-on-canvas; keep `src/lib/theme.ts` and `src/lib/a11y/__tests__/contrast-test.ts` in step with any change.
- **Feature-oriented.** UI in `components`, logic in `hooks`, data access in the feature's `api`/`queries`, shared infra in `src/lib`. Do not put business logic in route files.
- **Env:** only `EXPO_PUBLIC_*` values reach the client. Never commit a real `.env`; `.env.example` documents keys. No service-role key, ever, in app code.
- **Supabase:** Row Level Security is mandatory on every table; a migration without policies is incomplete. Grants are explicit — do not assume default privileges. Types come from `src/types/database.ts` (`npm run db:types`); never hand-write table types. Profile writes send only `display_name`/`avatar_url` — the column grant rejects timestamps. Never weaken RLS to unblock a feature. See [docs/supabase.md](./docs/supabase.md).
- **Expo:** never create or edit `ios/`/`android/` (CNG). Configure native behavior in `app.json` + config plugins. Fetch the SDK-58 docs before trusting memory.
- **Keep dependencies minimal.** A package must serve the current phase. Install on need, remove when unused.
- **Commits:** small, phase-scoped, imperative messages. Shipping/merging is the human's call.

## Testing baseline

Two executable layers:

- **Database:** **9 files, 125 assertions** — schema, visitor access, member ownership, constraints/cascades, the profile trigger, profile self-repair, the counts view + feed indexes, authoring under RLS (publish, edit, replace Steps, cross-member rejection, cascade), and the Phase 07 RLS audit (RLS on every table, ≥1 policy each, no anon writes, read-only categories, counts view, column grants) (`npm run test:db`).
- **App:** **37 suites, 272 tests** — auth errors, validation, redirects, provider session restore/sign-out (including cache clearing), screens, the guard, feed/card/detail rendering, filters, empty/error/offline states, pagination mapping, feed caching, the authoring schema/form/screens, author-only detail actions, likes/bookmarks (optimistic success + rollback, Saved list, the Visitor → sign-in pending flow), the Profile tab (summary, initials, stats, name save/rollback, My content, sign-out), the guest escape from sign-in, and the Phase 07 Sentry guard/scrubber, contrast (with palette-mirror check), tap-target, and performance helpers (`npm test`, Jest + RNTL 14).

"Done" means `format:check`, `lint`, `typecheck`, `npm test`, `test:db` where the database changed, and the bundle checks actually ran and passed — never claimed. RNTL 14's `render`, `renderHook`, `fireEvent`, and `act` are async; await them.

## Capabilities

Resolved from the environment on 2026-12-11. Missing providers degrade visibly; they never block.

| Capability | Provider | Fallback |
|---|---|---|
| Correctness review | none installed | inline review bars |
| Security review | none installed | inline pass; RLS diffs get manual scrutiny |
| Parsimony review | none installed | inline over-engineering pass |
| Product review (built vs spec) | harness browser over `expo start --web` | inline checklist + screenshots |
| Docs lookup | websearch + webfetch | Expo SDK-58 docs, Supabase docs |
| Browser | OpenCode browser tool (web only) | manual checks, Expo Go |
| Gate tools | `tsc`, ESLint, Prettier, `expo-doctor`, web export, `npm test`, `npm run test:db` | none |
| Plan canvas | none installed | inline drafts |
| Craft moves | none installed | `[OPEN-SPIKE]` degrades to `[OPEN]` |
| Model tiers | no per-agent model routing configured | everything on the session model |

- model-tiers: fallback — all spawns use the session model.

## Decisions & pushback

The spec is the objective function. If a request conflicts with it, or would over-engineer a solution, say so and propose the smaller option before building. Do not expand scope, add dependencies, or skip a gate without explicit approval.
