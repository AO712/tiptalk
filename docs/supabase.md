# Supabase

Supabase is the backend: Postgres, auth, and storage. Phase 01 ships the schema, RLS policies, seed data, and generated types.

## The project

| | |
|---|---|
| Project ref | `vjltybfxbijadiayobtg` |
| Region | `aws-1-eu-west-1` |
| Postgres | 17.12 |
| Connection | Session pooler, port `5432` |

The database URL and the public key live in `.env.supabase.local` (gitignored). The app only ever sees the two `EXPO_PUBLIC_*` values in `.env.local`.

## Keys and safety

- The **public/publishable key** (`sb_publishable_…`, the anon key's replacement) is public by design. Every table is protected by RLS, so it grants only what policies allow.
- The **secret/service-role key** bypasses RLS. It must never appear in this repository, in an `EXPO_PUBLIC_*` variable, or in any client bundle.
- No real keys go in `.env.example` or any tracked file. `.gitignore` excludes `.env` and `.env.*` while allowing `.env.example`.

## Client

`src/lib/supabase/client.ts` exposes `getSupabase(): SupabaseClient<Database>`:

- lazily created on first call, so the app boots without env vars;
- sessions persisted through AsyncStorage and refreshed automatically;
- typed with `src/types/database.ts`, generated from the live database.

## Commands

There is **no local Supabase stack on this machine** (Docker is unavailable), so every command targets the hosted project.

```bash
# Apply pending migrations (+ the seed, when migrations are applied)
npx supabase db push --include-seed --remote="$SUPABASE_DB_URL" --yes

# Apply supabase/seed.sql on its own — idempotent, safe to re-run
npm run db:seed

# Regenerate src/types/database.ts from the live schema
npm run db:types

# Run the pgTAP policy tests
npm run test:db
```

`SUPABASE_DB_URL` is read from `.env.supabase.local` by the npm scripts; pass `--remote=` explicitly when calling the CLI.

Migrations are **append-only** files in `supabase/migrations/`. Never edit an applied migration — add a new one.

### Deviation: Dockerless pgTAP

The spec's `npx supabase db reset` / `npx supabase test db` loop assumes Docker. Neither runs here:

- `supabase test db --remote` fails with `DockerRunError` (the CLI still needs a container to run `pg_prove`).
- `supabase db reset` only targets a local database.

Instead, `scripts/db-test.mjs` (`npm run test:db`) connects with `pg`, creates and populates the `tests`/`pgtap` helpers, runs the same SQL files from `supabase/tests/database/`, parses the TAP output (including plan counts), and rolls back. `pg` is a devDependency; pgTAP and a `tests` schema are installed in the hosted database and persist between runs. The `tests` schema is revoked from `anon`/`authenticated`, so it is server-side only.

## Schema

| Table | Purpose |
|---|---|
| `profiles` | One row per auth user; `id` → `auth.users(id)` on delete cascade |
| `categories` | Eight fixed reference rows, slug PK, ordered by `position` |
| `tips` | Tips and Guides; `kind` is `tip` or `guide`; `body` is the text, or a Guide's intro |
| `guide_steps` | Ordered steps for a Guide; unique `(tip_id, position)` |
| `tip_likes` | PK `(tip_id, member_id)` |
| `bookmarks` | PK `(tip_id, member_id)` |

Categories ship inside the schema migration (reference data), not `seed.sql`. There is no `published` column: row existence means published.

## Access rules

RLS is enabled on every table. Grants are written out explicitly in `20261211090200_grants.sql` rather than relying on default privileges.

| Table | `anon` | `authenticated` |
|---|---|---|
| `categories` | `select` all | `select` all |
| `profiles` | `select` all | `select` all; `update (display_name, avatar_url)` own row |
| `tips` | `select` all | `select` all, `insert/update/delete` own |
| `guide_steps` | `select` all | `select` all, `insert/update` through an owned **Guide**, `delete` own |
| `tip_likes` | none | `select/insert/delete` own |
| `bookmarks` | none | `select/insert/delete` own |

"A Member sees and manages their own reactions only." No cross-member writes; no reading another Member's bookmarks or likes. Steps may only be attached to rows whose `kind = 'guide'`; deletion stays ownership-only so an owner can still clean up steps if a row's kind changes. Profile updates are column-level, so `created_at`/`updated_at` cannot be rewritten through the API. `tip_likes` and `bookmarks` are private, so public like counts need a `security definer` view — deferred to Phase 03 (tracked in ROADMAP).

Never weaken RLS to unblock a feature — fix the policy or change the design.

## Seed data

`supabase/seed.sql` creates two demo Members and published content:

```
maya@tiptalk.test / noah@tiptalk.test — password: tiptalk-demo
```

Five tips/guides, six guide steps, three likes, one bookmark. Tips and steps upsert by key so edits reach an existing database; auth rows, likes, and bookmarks stay insert-only.

The accounts use a known password and are **development-only**. The project ref is public, but the publishable key is not committed; even so, remove or rotate these accounts before any production build — tracked as a Phase 07 release gate in ROADMAP.md.

`supabase db push --include-seed` only seeds while it is applying migrations; on an already-migrated database it reports "up to date" and skips the seed. Use `npm run db:seed` for seed-only changes.
