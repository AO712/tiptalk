# Phase 00: Project foundation

## Goal

Turn the current Expo scaffold into a reliable, production-oriented foundation: a maintainable structure, working NativeWind styling with a defined visual language, code-quality tooling, environment handling, a Supabase client scaffold, and CI — with no product features.

## Coordination

- Depends on: none
- Surface: `app/**`, `src/**`, `assets/**`, `package.json`, `package-lock.json`, `tsconfig.json`, `app.json`, `babel.config.js`, `metro.config.js`, `tailwind.config.js`, `global.css`, `nativewind-env.d.ts`, `.gitignore`, `.env.example`, `AGENTS.md`, `README.md`, `.github/**`, `docs/phase-0-summary.md`
- Complexity: standard

## Requirements

1. **Structure.** Keep routes in `app/` (thin screens). Create `src/components/ui`, `src/features/` (documented convention, no empty feature dirs), `src/lib`, `src/config`. Remove any residual `src/app/`. The `@/*` → `src/*` alias must work from route files.
2. **Version health.** Stay on Expo SDK 58 / RN 0.88 / React 19.3. Run `npx expo-doctor`; fix mismatches with `npx expo install --fix`, never by blind `npm install` of native packages.
3. **NativeWind.** Keep NativeWind 4 and make it actually work: import `global.css` in the root layout, ensure Tailwind `content` covers `app/**` and `src/**`, verify the Babel/Metro config against the NativeWind docs for this Expo SDK. If 4.2.x is incompatible, choose the SDK-compatible version and record the change in an ADR.
4. **Design tokens.** Extend `tailwind.config.js` with semantic tokens — canvas, surface, ink, ink-muted, accent, accent-soft, border — derived from warm off-white `#FAF7F2`, near-black `#141414`, and orange `#E8590C`. Add a type scale and spacing only as far as the first screens need. Set splash and Android adaptive-icon backgrounds to the canvas color; set `userInterfaceStyle` to `light` for now.
5. **Styling convention.** NativeWind `className` only; shared primitives in `src/components/ui` (e.g. `Screen`, `AppText`/`Button`) with typed variant props; a dependency-free `cn()` helper. One home screen demonstrates the tokens (brand name, tagline, no product UI). Document the rule in `CLAUDE.md` (already drafted) and keep it truthful.
6. **Tooling.** ESLint flat config compatible with SDK 58 (`expo lint`), Prettier with `eslint-config-prettier`, `prettier-plugin-tailwindcss` for class ordering, and scripts: `lint`, `format`, `format:check`, `typecheck`. Do not add a test runner in this phase.
7. **Environment.** Add `.env.example` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (empty values). Create `src/config/env.ts` with typed access that validates lazily — importing the app must not crash when vars are absent. Ignore `.env`, `.env.*` (allowing `.env.example`) in `.gitignore`.
8. **Supabase scaffold.** Add `src/lib/supabase/client.ts`: lazy singleton, AsyncStorage session persistence, `autoRefreshToken`, `detectSessionInUrl: false`, anon key only. If env is missing, the accessor throws a descriptive error at call time, not import time. Add `docs/supabase.md` covering project creation, keys, local CLI usage, the future `supabase/migrations` location, and the RLS-is-mandatory rule. No tables, no auth flows.
9. **Dependency prune.** Remove the deferred packages listed in ROADMAP (TanStack Query, Zustand, RHF + resolvers + Zod, date-fns, lucide, image-picker, notifications, haptics, file-system, device). Keep the Expo scaffold baseline, NativeWind's chain (reanimated, worklets, gesture-handler, safe-area-context, screens), `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, and `expo-secure-store` (already referenced by an `app.json` plugin). Verify `expo-doctor` after removal.
10. **App identity.** Display name `Tip Talk` (slug/scheme stay `tiptalk`), remove the stale "Edit src/app/index.tsx" copy, and point the splash at the canvas color.
11. **README + AGENTS bridge.** Replace the one-line README with real setup/commands/structure/Supabase notes. `AGENTS.md` must keep the Expo guidance, add the pstack bridge (read `CLAUDE.md`, start sessions with `/ps-resume`), and state that routes live in `app/`.
12. **CI.** `.github/workflows/ci.yml`: on push and PR to `main`, Node 22 with npm cache → `npm ci` → lint → typecheck → `npx expo-doctor` → `npx expo export --platform web`.
13. **Summary.** Write `docs/phase-0-summary.md`: decisions, commands actually executed with their results, and outstanding issues (including simulator availability).

## Acceptance criteria

- [ ] `npx tsc --noEmit` exits 0.
- [ ] `npm run lint` exits 0 with zero warnings.
- [ ] `npm run format:check` exits 0.
- [ ] `npx expo-doctor` reports no issues, or every remaining warning is documented in the summary with a reason.
- [ ] `npx expo export --platform web` exits 0 and the exported bundle includes the home route.
- [ ] The home screen renders with `className` tokens: warm canvas, near-black text, visible orange accent — verified in the browser (screenshot in the summary).
- [ ] The app boots with no `.env` file present and shows the home screen; calling the Supabase accessor without env throws a descriptive error.
- [ ] `.env.example` exists with both keys empty; `.env`, `.env.local`, `.env.production` are ignored (`git check-ignore` succeeds on each); no real key appears in tracked files.
- [ ] Every pruned package is absent from `package.json` and `npm ls <pkg>` reports it missing.
- [ ] `app/` contains only routes; `src/app` does not exist; a route file imports from `@/` successfully.
- [ ] CI workflow YAML parses, triggers on push/PR to `main`, and runs the same commands that passed locally.
- [ ] README documents prerequisites, install, env setup, dev start, lint/typecheck/format, structure, and Supabase setup.
- [ ] `AGENTS.md` bridges to `CLAUDE.md`, uses the `app/` route location, and starts sessions with `/ps-resume`.
- [ ] No auth, database, feed, tip, category, like, or bookmark implementation exists.
- [ ] `docs/phase-0-summary.md` records what ran, what passed, and what remains unverified.

## Hardstop / kill criteria

- NativeWind cannot be made to work on SDK 58 without downgrading Expo → stop and present options (version change vs styling alternative) instead of forcing it.
- Pruning breaks the dependency graph (peer conflicts, broken Expo modules) → stop with the exact conflict, don't paper over it.
- A required check cannot run (no Android emulator, no iOS simulator on this Windows machine) → record it as outstanding; never claim a device verification that did not happen.

## Open questions

- [OPEN: final orange accent — proposal `#E8590C`; confirm at the first UI review.]
- [OPEN: ESLint setup — follow whatever `npx expo lint` generates for SDK 58 rather than hand-rolling a config.]
- [OPEN: template extras (`@expo/ui`, `expo-symbols`, `expo-glass-effect`, `expo-image`, `expo-web-browser`) — keep only those referenced by `app.json` plugins or the first screens; drop the rest.]
- [OPEN: Prettier options — proposal: double quotes, semicolons, width 100, trailing commas `all`.]

## Out of scope

- Authentication, profiles, tips, guides, feeds, categories, likes, bookmarks.
- Database schema, migrations, RLS, Supabase project provisioning.
- Jest, Maestro, Sentry.
- Dark mode, web production support, store submission.
