# Phase 01: Data model & access rules

## Goal

Define the Postgres schema that the product runs on — Tips, Guides, Steps, Categories, Likes, Bookmarks, Profiles — with Row Level Security from the first migration, typed clients, seed data, and executable policy tests.

## Coordination

- Depends on: 00
- Surface: `supabase/**`, `src/lib/supabase/**`, `src/types/database.ts`, `tests/db/**`
- Complexity: hard
- Review: full

## Requirements

1. **Local workflow.** Supabase CLI available (`npx supabase`), config committed under `supabase/`, and a documented `npx supabase start` / `db reset` loop. Migrations are append-only files in `supabase/migrations/`.
2. **Schema** (names follow CONTEXT.md):
   - `profiles`: `id uuid` PK references `auth.users(id)` on delete cascade, `display_name text`, `avatar_url text null`, timestamps.
   - `categories`: `id text` slug PK, `name text unique`, `position int` — seeded with the eight fixed categories.
   - `tips`: `id uuid` PK default `gen_random_uuid()`, `author_id uuid` → profiles, `category_id text` → categories, `kind text check in ('tip','guide')`, `title text`, `body text` (the tip's text, or a Guide's intro), timestamps. At least one published tip and one guide in seed data for development.
   - `guide_steps`: `id uuid`, `tip_id uuid` → tips on delete cascade, `position int`, `body text`, unique `(tip_id, position)`.
   - `tip_likes`: PK `(tip_id, member_id)`, both FKs with cascade, `created_at`.
   - `bookmarks`: same shape as `tip_likes`.
3. **Indexes** for the read paths: `tips(category_id, created_at desc)`, `tips(author_id)`, `guide_steps(tip_id, position)`, `tip_likes(member_id)`, `bookmarks(member_id, created_at desc)`.
4. **RLS on every table**, enabled and forced where appropriate:
   - Public (Visitor/anon) `select` on `categories`, `tips`, `guide_steps`, `profiles`; never `insert/update/delete`.
   - Authenticated Member: insert/update/delete own `tips`; full control of own `guide_steps` rows through the parent tip's ownership; insert/delete own `tip_likes` and `bookmarks`; update own `profiles` row.
   - No cross-member writes; no reading another Member's bookmarks.
5. **Profile creation trigger** on `auth.users` insert creates the matching `profiles` row, copying the display name from sign-up metadata when present.
6. **Types.** Generate `src/types/database.ts` from the local database and type the Supabase client with it; no hand-written table types.
7. **Tests.** pgTAP policy tests runnable with `npx supabase test db`: visitor reads published content and cannot write; a Member can write only their own rows; a Member cannot update or delete another Member's tip; duplicate likes/bookmarks are rejected; deleting a tip cascades steps/likes/bookmarks.
8. **Docs.** Update `docs/supabase.md` with the migration/seed/test commands and the RLS policy inventory.

## Acceptance criteria

- [ ] `npx supabase db reset` applies every migration and seed cleanly from scratch.
- [ ] The eight categories exist exactly once, in the documented order.
- [ ] `npx supabase test db` passes every pgTAP test.
- [ ] A direct anon-key query returns published tips and guide steps but cannot insert/update/delete anything.
- [ ] A Member JWT can create a tip, edit it, and cannot touch another Member's tip (verified by test).
- [ ] `tip_likes` and `bookmarks` reject a duplicate row for the same member and tip.
- [ ] `src/types/database.ts` is generated, compiles under strict TypeScript, and the typed client uses it.
- [ ] No service-role key is required by any client-side code path.
- [ ] Seed data includes at least one Tip and one Guide with two or more Steps per category-independent demo user.

## Hardstop / kill criteria

- Supabase CLI cannot run locally on this machine (Docker missing) → stop, report, and propose hosted-project migrations as the fallback rather than hand-editing SQL in the dashboard.
- A policy cannot be expressed without leaking another Member's data → stop and escalate; never weaken RLS to unblock.

## Open questions

- [OPEN: category PK — slug (`technology`) vs numeric with slug; proposal: text slug for readable URLs and seeds.]
- [OPEN: delete semantics — hard delete with cascade (proposal) vs soft delete/archival.]
- [OPEN: whether Guides need a separate `summary` field distinct from `body`; proposal: no, `body` is the intro.]

## Out of scope

- Auth screens and session handling (02).
- UI, queries, and mutations (03–06).
- Image storage buckets.
- Moderation, reporting, analytics.
