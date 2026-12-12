# 0003. Hosted Supabase and a Dockerless pgTAP runner

Status: accepted (2026-12-11)

## Context

Phase 01 needed a real Postgres database with RLS, seed data, generated types, and executable policy tests. The spec assumed the standard Supabase local stack (`supabase start` / `db reset` / `test db`), but Docker is not installed on the Windows development machine, so none of those commands run. The alternatives were: install Docker, hand-edit SQL in the hosted dashboard, or run everything against a hosted Supabase project with a small local runner. Hand-editing was rejected outright — migrations would stop being reproducible. Docker remains unavailable, so the choice was hosted-only.

## Decision

Use a hosted Supabase project (`vjltybfxbijadiayobtg`, `aws-1-eu-west-1`) for development. Apply migrations with `supabase db push --remote=…`, seed with `npm run db:seed`, generate types with `npm run db:types`, and run pgTAP through `scripts/db-test.mjs` (`npm run test:db`): a `pg`-based runner that executes the same `supabase/tests/database/*.sql` files, validates TAP plan counts, and rolls back each file. The seed is idempotent by key, so re-running is safe.

Rejected: local Supabase (no Docker), dashboard edits (unreproducible), and skipping policy tests (RLS is the security boundary for the whole product).

## Consequences

+ One command per operation, no Docker dependency; the same SQL files still run under `supabase test db` on a machine that has Docker.
+ RLS and grants are exercised against the real engine, including auth schema and GoTrue roles.
+ Type generation reads the live schema, so drift shows up immediately.
- The hosted database is shared state: test helpers and seed demo accounts persist, and a mistake is not one `db reset` away from repair.
- The runner is project code that must stay correct (TAP parsing, rollback). It is not the official `pg_prove`.
- The demo accounts must be removed before production; tracked as a Phase 07 gate.
- Update (2026-12-12): Supabase CLI **2.109.0** removed `--remote=`; migrations now use `db push --db-url=…` (see `docs/supabase.md`). The decision above is unchanged.
