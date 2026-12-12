# Phase 01: Data model & access rules

## Goal

Define the Postgres schema that the product runs on — Tips, Guides, Steps, Categories, Likes, Bookmarks, Profiles — with Row Level Security from the first migration, typed clients, seed data, and executable policy tests.

## Coordination

- Depends on: 00
- Surface: `supabase/**`, `src/lib/supabase/**`, `src/types/database.ts`, `scripts/db-*.mjs`
- Complexity: hard
- Review: full

## Requirements

1. **Hosted workflow** (deviation from local Docker, approved 2026-12-11). Supabase CLI available (`npx supabase`), config committed under `supabase/`, and a documented `db push` / `db:seed` / `db:types` / `test:db` loop against the hosted project. Migrations are append-only files in `supabase/migrations/`.
2. **Schema** (names follow CONTEXT.md):
   - `profiles`: `id uuid` PK references `auth.users(id)` on delete cascade, `display_name text`, `avatar_url text null`, timestamps.
   - `categories`: `id text` slug PK, `name text unique`, `position int` — seeded with the eight fixed categories.
   - `tips`: `id uuid` PK default `gen_random_uuid()`, `author_id uuid` → profiles, `category_id text` → categories, `kind text check in ('tip','guide')`, `title text`, `body text` (the tip's text, or a Guide's intro), timestamps. At least one published tip and one guide in seed data for development.
   - `guide_steps`: `id uuid`, `tip_id uuid` → tips on delete cascade, `position int`, `body text`, unique `(tip_id, position)`.
   - `tip_likes`: PK `(tip_id, member_id)`, both FKs with cascade, `created_at`.
   - `bookmarks`: same shape as `tip_likes`.
3. **Indexes** for the read paths: `tips(category_id, created_at desc)`, `tips(author_id)`, `guide_steps(tip_id, position)`, `tip_likes(member_id)`, `bookmarks(member_id, created_at desc)`. **Amended 2026-12-12 (Phase 03):** add `tips(created_at desc, id desc)` and `tips(category_id, created_at desc, id desc)` for stable newest-first cursor pagination — recorded here rather than added as ad-hoc SQL. The earlier `tips(category_id, created_at desc)` is a strict prefix of the new category index, so Phase 03 drops it (`20261212130000_phase03_drop_superseded_index.sql`) instead of maintaining two indexes for one read path.
4. **RLS on every table**, enabled and forced where appropriate:
   - Public (Visitor/anon) `select` on `categories`, `tips`, `guide_steps`, `profiles`; never `insert/update/delete`.
   - Authenticated Member: insert/update/delete own `tips`; insert/update own `guide_steps` rows only while the parent row is a Guide and the Member owns it (delete stays ownership-only so a kind change can't orphan steps); insert/delete own `tip_likes` and `bookmarks`; update the editable columns (`display_name`, `avatar_url`) of their own `profiles` row.
   - No cross-member writes; no reading another Member's bookmarks.
5. **Profile creation trigger** on `auth.users` insert creates the matching `profiles` row, copying the display name from sign-up metadata when present.
6. **Types.** Generate `src/types/database.ts` from the live schema and type the Supabase client with it; no hand-written table types.
7. **Tests.** pgTAP policy tests runnable with `npm run test:db` (Dockerless runner over the same SQL files): visitor reads published content and cannot write; a Member can write only their own rows; a Member cannot update or delete another Member's tip; duplicate likes/bookmarks are rejected; deleting a tip cascades steps/likes/bookmarks.
8. **Docs.** Update `docs/supabase.md` with the migration/seed/test commands and the RLS policy inventory.

## Acceptance criteria

- [x] Every migration and the seed apply cleanly to the hosted database in order, and re-pushing is a no-op (provisioning run applied schema + RLS + seed; the grants migration landed in a follow-up push).
- [x] The eight categories exist exactly once, in the documented order.
- [x] `npm run test:db` passes every pgTAP test (5 files, 85 assertions, 0 failures).
- [x] A direct anon-key query returns published tips and guide steps but cannot insert/update/delete anything (REST probe: reads 200; likes/bookmarks reads and all writes 401 `42501`).
- [x] A Member JWT can create a tip, edit it, and cannot touch another Member's tip (verified by test).
- [x] `tip_likes` and `bookmarks` reject a duplicate row for the same member and tip.
- [x] `src/types/database.ts` is generated, compiles under strict TypeScript, and the typed client uses it.
- [x] No service-role key is required by any client-side code path (`grep` shows only the "must never ship" comment; env carries the public key).
- [x] Seed data includes at least one Tip and one Guide with two or more Steps per category-independent demo user.

## Hardstop / kill criteria

- ~~Supabase CLI cannot run locally on this machine (Docker missing) → stop, report, and propose hosted-project migrations as the fallback rather than hand-editing SQL in the dashboard.~~ **Triggered and resolved:** Docker is absent; migrations, seeding, type generation, and tests run against the hosted project via `scripts/db-*.mjs`. No SQL was hand-edited in the dashboard.
- A policy cannot be expressed without leaking another Member's data → stop and escalate; never weaken RLS to unblock.

## Open questions

Resolved during the build:

- [DECIDED: category PK — text slug (`technology`), for readable URLs and seeds.]
- [DECIDED: delete semantics — hard delete with cascade.]
- [DECIDED: Guides have no separate `summary`; `body` is the intro.]
- [DECIDED: no `published`/status column — Phase 04 publishes immediately, so row existence = published.]
- [DECIDED: demo seed derived from fixture IDs; tests scope counts to fixture IDs because seeded content is visible to anon.]
- [DEFERRED: public like counts — likes/bookmarks stay private; Phase 03 adds a `security definer` count view.]
- [DEFERRED: step reordering — `unique (tip_id, position)` is immediate; Phase 04 must renumber in two statements or switch to a deferred constraint when the reorder UI lands.]

## Out of scope

- Auth screens and session handling (02).
- UI, queries, and mutations (03–06).
- Image storage buckets.
- Moderation, reporting, analytics.
