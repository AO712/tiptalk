# 0002. Routes at `app/`, everything else under `src/`

Status: accepted (2026-12-11)

## Context

The initial scaffold placed routes at `src/app/`; uncommitted work moved them to `app/` at the repo root, which is Expo Router's default convention and the shape the Expo documentation assumes. The app also needs a feature-oriented home for components, hooks, and data access that is not itself routable. Alternatives considered: keep everything under `src/` (single root, but diverges from the default scaffold and requires moving routes back), or co-locate features inside `app/` (Expo Router would treat non-route files as routes unless escaped).

## Decision

`app/` holds routes only — thin screens that compose features. All non-route code lives under `src/`: `src/components/ui` for shared primitives, `src/features/<feature>/` for feature modules, `src/lib` for infrastructure, `src/config` for typed configuration. The `@/*` alias maps to `src/*`, so route files import features as `@/features/...`.

## Consequences

+ Matches Expo's default documentation and the current working tree, minimizing churn.
+ Clear seam between navigation and product logic; features stay testable without the router.
- Two top-level source roots (`app/`, `src/`) must be explained once — this ADR and CLAUDE.md do that.
- Feature modules must never import from `app/`; that discipline has to be reviewed, not enforced by the compiler.
