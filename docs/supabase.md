# Supabase

Supabase is the backend: Postgres, auth, and storage. Phase 01 ships the schema, RLS policies, seed data, and generated types; Phase 02 adds email/password auth and the client session layer; Phase 03 adds public browsing reads — a counts-only view and pagination indexes.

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
npx supabase db push --include-seed --db-url="$SUPABASE_DB_URL" --yes

# Apply supabase/seed.sql on its own — idempotent, safe to re-run
npm run db:seed

# Regenerate src/types/database.ts from the live schema
npm run db:types

# Run the pgTAP policy tests
npm run test:db
```

Supabase CLI **2.109.0** uses `--db-url=`; the older `--remote=` flag is rejected. `SUPABASE_DB_URL` is read from `.env.supabase.local` by the npm scripts; pass the same value as `--db-url=` when calling the CLI.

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
| `tip_like_counts` | View: `(tip_id, likes)`, security-definer, counts only |

Categories ship inside the schema migration (reference data), not `seed.sql`. There is no `published` column: row existence means published. Feed pagination indexes live in `20261212120000_phase03_feed_reads.sql`: `tips(created_at desc, id desc)` for the global feed and `tips(category_id, created_at desc, id desc)` for a filtered feed. The wider category index supersedes Phase 01's `tips(category_id, created_at desc)`, so `20261212130000_phase03_drop_superseded_index.sql` drops the old one. Both new indexes are pinned by `pg_get_indexdef` in `07-like-counts.test.sql`, not just by name.

## Access rules

RLS is enabled on every table. Grants are written out explicitly in `20261211090200_grants.sql` rather than relying on default privileges.

| Table | `anon` | `authenticated` |
|---|---|---|
| `categories` | `select` all | `select` all |
| `profiles` | `select` all | `select` all; `insert (id, display_name)` own row; `update (display_name, avatar_url)` own row |
| `tips` | `select` all | `select` all, `insert/update/delete` own |
| `guide_steps` | `select` all | `select` all, `insert/update` through an owned **Guide**, `delete` own |
| `tip_likes` | none | `select/insert/delete` own |
| `bookmarks` | none | `select/insert/delete` own |
| `tip_like_counts` (view) | `select` counts | `select` counts |

"A Member sees and manages their own reactions only." No cross-member writes; no reading another Member's bookmarks or likes. Steps may only be attached to rows whose `kind = 'guide'`; deletion stays ownership-only so an owner can still clean up steps if a row's kind changes. Profile inserts and updates are column-level, so `created_at`/`updated_at` cannot be set or rewritten through the API. `tip_likes` and `bookmarks` stay private; public like counts come from `tip_like_counts`, a security-definer view that selects only `(tip_id, count)` and no member identifiers. The view is read-only — Postgres refuses writes to a grouped view (`55000`), pinned in pgTAP. The likes policy is not loosened. When Phase 04 adds drafts, the view must join `tips` with the published predicate so it never counts a non-public row; the view comment says so.

Never weaken RLS to unblock a feature — fix the policy or change the design.

### Profile self-repair

`20261212090000_profile_self_repair.sql` adds `profiles_insert_own` (`id = auth.uid()`) and `grant insert (id, display_name)`. The trigger normally creates the row, but onboarding can repair a missing profile without a client-facing `id` update. Phase 02's `saveDisplayName` selects first, then inserts or updates — an upsert would also try to update `id`, which the column grant rejects.

## Auth

- Email + password, with password reset by email. Email confirmation stays **on**.
- Sign-up passes `display_name` in `raw_user_meta_data`; `handle_new_user` writes the Profile row.
- The reset redirect is `tiptalk://reset-password`. The app honours PKCE codes only, then sets a new password.
- Sessions persist in AsyncStorage through the Supabase client; the app only ever uses the publishable key.
- Sign-up and reset delivery use Supabase's email service. The hosted project is rate-limited (`429 over_email_send_rate_limit`), so end-to-end email verification needs SMTP configured.

## Seed data

`supabase/seed.sql` creates two demo Members and published content:

```
maya@tiptalk.test / noah@tiptalk.test — password: tiptalk-demo
```

Five tips/guides, six guide steps, three likes, one bookmark. Tips and steps upsert by key so edits reach an existing database; auth rows, likes, and bookmarks stay insert-only.

GoTrue scans `auth.users.confirmation_token`, `recovery_token`, `email_change_token_new`, and `email_change` into strings. They must be `''`, not `NULL`, or password grants fail with `Database error querying schema`. The seed writes empty strings and repairs older rows on conflict; `tests.create_member` follows the same shape.

The accounts use a known password and are **development-only**. The project ref is public, but the publishable key is not committed; even so, remove or rotate these accounts before any production build — tracked as a Phase 07 release gate in ROADMAP.md.

`supabase db push --include-seed` only seeds while it is applying migrations; on an already-migrated database it reports "up to date" and skips the seed. Use `npm run db:seed` for seed-only changes.
