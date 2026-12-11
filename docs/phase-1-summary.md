# Phase 01 — Implementation summary

Date: 2026-12-11
Project: hosted Supabase `vjltybfxbijadiayobtg` (`aws-1-eu-west-1`, Postgres 17.12)

## What shipped

- **Schema** (`supabase/migrations/20261211090000_init_schema.sql`): `profiles`, `categories`, `tips`, `guide_steps`, `tip_likes`, `bookmarks`; `updated_at` triggers; one-profile-per-auth-user trigger (`handle_new_user`, `security definer`, copies `display_name` from sign-up metadata with an email-local-part fallback); the eight fixed categories as reference data.
- **Indexes** for the documented read paths: `tips(category_id, created_at desc)`, `tips(author_id)`, unique `guide_steps(tip_id, position)`, `tip_likes(member_id)`, `bookmarks(member_id, created_at desc)`.
- **RLS** (`20261211090100_rls_policies.sql`): enabled on all six tables.
  - `anon`: select `categories`, `profiles`, `tips`, `guide_steps`; nothing else.
  - `authenticated`: select all published content; `update` own profile; CRUD own tips; step writes gated by ownership of the parent tip; own-row likes and bookmarks.
- **Explicit grants** (`20261211090200_grants.sql`): the project's default ACL did not cover the new tables, so `anon`/`authenticated` privileges are written out. No `grant` to `anon` on `tip_likes`/`bookmarks` or for any write.
- **Seed** (`supabase/seed.sql`): two demo Members (`maya@tiptalk.test`, `noah@tiptalk.test`, password `tiptalk-demo`), five tips/guides, six steps, three likes, one bookmark. Fully idempotent.
- **Tests** (`supabase/tests/`, `scripts/db-test.mjs`): 5 files, 77 pgTAP assertions covering schema, visitor access, member ownership, constraints/cascades, and the profile trigger.
- **Types**: `src/types/database.ts` generated from the live schema, consumed by `getSupabase(): SupabaseClient<Database>`.
- **Scripts**: `npm run test:db`, `npm run db:types`, `npm run db:seed`.
- **Docs**: `docs/supabase.md` rewritten for the hosted workflow; `CLAUDE.md`, `.env.example`, `supabase/README.md`, spec, and ROADMAP updated.

## Deviation from the spec

The spec assumed a local Supabase stack. **Docker is not available on this machine**, so:

- `npx supabase db reset` and `npx supabase test db` cannot run (`--remote` still fails with `DockerRunError`).
- All work targets the hosted project with `db push --remote=…`; seeding is `npm run db:seed` because `db push --include-seed` skips the seed once migrations are applied.
- pgTAP runs through `scripts/db-test.mjs` (`pg` devDependency): it installs the `tests`/`pgtap` helpers, executes the same SQL files, parses TAP output, and rolls back each file.

Requirement 1 and the first acceptance criterion were rewritten to this reality; the hardstop was triggered and resolved without hand-editing SQL in the dashboard.

## Decisions recorded

- Category PK is the text slug; hard delete with cascade.
- No separate Guide `summary`; `body` is the intro.
- No `published`/status column — Phase 04 publishes immediately, so row existence means published.
- Likes and bookmarks stay private. Public like counts need a `security definer` view in Phase 03; tracked in ROADMAP. RLS was not loosened.
- Tests scope counts to fixture IDs, because seeded demo content is visible to `anon`.

## Checks actually run

| Command | Result |
|---|---|
| `supabase db push --include-seed --remote=… --yes` (fresh project) | applied 2 migrations + seed, exit 0 |
| `supabase db push --remote=… --yes` (grants migration) | applied 1 migration, exit 0 |
| `supabase db push --include-seed …` (re-run) | "Remote database is up to date", no-op, exit 0 |
| `supabase/seed.sql` re-applied directly | counts unchanged: profiles 2, tips 5, steps 6, likes 3, bookmarks 1 |
| `npm run test:db` | **5 files · 77 passed · 0 failed**, exit 0 |
| `npm run db:types` | regenerated `src/types/database.ts`, 9590 bytes (deterministic across runs) |
| `npm run db:seed` | exit 0 — `{"profiles":"2","tips":"5","steps":"6"}` |
| Anon REST probe (public key only) | reads `tips`/`guide_steps`/`categories`/`profiles` → 200; `tip_likes`/`bookmarks` reads and all writes → 401 `42501` |
| `npm run format:check` | exit 0 (after formatting the CLI-generated `supabase/config.jsonc`) |
| `npm run lint` | exit 0, zero warnings |
| `npm run typecheck` | exit 0 |
| `npx expo-doctor` | 20/20 passed (Git on `PATH`) |
| `npx expo export --platform web` | exit 0 |

## Not verified (honest gaps)

- **No local database**: `db reset`/`supabase test db` are untestable without Docker; the hosted runner is the substitute.
- **Native devices**: no Android SDK or iOS simulator. Only Metro/web/Expo Go were available; Phase 01 adds no UI, so this is unchanged from Phase 00.
- **CI**: workflow commands pass locally, but no push has exercised them.
- **Hosted project hygiene**: the demo users use a known password and `email_confirmed_at` is set. Development-only; do not reuse the project for production without removing them.
- **SQL linting**: no `supabase db lint --remote` run in this phase.
