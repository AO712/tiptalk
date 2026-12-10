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
| Backend | Supabase (`@supabase/supabase-js`), anon key only, client scaffold |
| Server state | TanStack Query — **Phase 03**, not installed yet |
| Forms / validation | React Hook Form + Zod — **Phase 04**, not installed yet |
| Icons | lucide-react-native — **Phase 03**, not installed yet |
| Tests | Jest + React Native Testing Library — **Phase 02**; pgTAP for the database in **Phase 01**; none yet |
| E2E | Maestro — **Phase 07**, none yet |
| CI | GitHub Actions (lint, typecheck, expo-doctor, web export) |

## Layout

```
app/                    # routes only — thin screens, no business logic
src/
  components/ui/        # shared presentational primitives (variant props, className)
  features/<feature>/   # feature modules: components, hooks, data access, types
  lib/                  # infrastructure: supabase client, env, monitoring
  config/               # typed config/env accessors
assets/                 # icons, images
docs/                   # dump, ADRs, summaries
specs/                  # phase contracts
supabase/               # migrations, seed, RLS tests (Phase 01)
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
```

Git is installed at `C:\Program Files\Git\cmd` on this machine; add it to PATH if a shell can't find `git`. No Android SDK or iOS simulator is available here — verify with Metro/web export and Expo Go when a device is at hand.

## Conventions

- **TypeScript strict.** No `any`; prefer `unknown` + narrowing. Types live next to the code that owns them.
- **Styling is NativeWind only.** No `StyleSheet` for new UI. Use semantic tokens: `bg-canvas`, `bg-surface`, `text-ink`, `text-ink-muted`, `bg-accent`, `text-accent`, `border-border`. Define variants on primitives in `src/components/ui`; screens never hand-roll buttons.
- **Palette:** warm off-white canvas, near-black ink, selective orange accent. Tokens live in `tailwind.config.js`, not inline hexes. Splash and adaptive-icon backgrounds match the canvas.
- **Feature-oriented.** UI in `components`, logic in `hooks`, data access in the feature's `api`/`queries`, shared infra in `src/lib`. Do not put business logic in route files.
- **Env:** only `EXPO_PUBLIC_*` values reach the client. Never commit a real `.env`; `.env.example` documents keys. No service-role key, ever, in app code.
- **Supabase:** Row Level Security is mandatory on every table; a migration without policies is incomplete. Use generated DB types once Phase 01 lands.
- **Expo:** never create or edit `ios/`/`android/` (CNG). Configure native behavior in `app.json` + config plugins. Fetch the SDK-58 docs before trusting memory.
- **Keep dependencies minimal.** A package must serve the current phase. Install on need, remove when unused.
- **Commits:** small, phase-scoped, imperative messages. Shipping/merging is the human's call.

## Testing baseline

No test suite exists yet. Phase 00 is verified by lint, typecheck, `expo-doctor`, and a web bundle; Phase 01 adds pgTAP policy tests with the data layer and Phase 02 adds Jest + RNTL with auth. Until then, "done" means those checks actually ran and passed — never claimed.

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
| Gate tools | `tsc`, ESLint, Prettier, `expo-doctor`, web export | no test runner until 02 |
| Plan canvas | none installed | inline drafts |
| Craft moves | none installed | `[OPEN-SPIKE]` degrades to `[OPEN]` |
| Model tiers | no per-agent model routing configured | everything on the session model |

- model-tiers: fallback — all spawns use the session model.

## Decisions & pushback

The spec is the objective function. If a request conflicts with it, or would over-engineer a solution, say so and propose the smaller option before building. Do not expand scope, add dependencies, or skip a gate without explicit approval.
