# Supabase

This directory holds the project configuration, append-only migrations, seed data, and pgTAP tests. Commit it to version control; `.temp/` and secrets are ignored.

Operational details — hosted project, commands, schema, access rules, and the Dockerless test runner — live in [../docs/supabase.md](../docs/supabase.md).

- `migrations/` — append-only SQL, applied with `supabase db push`.
- `seed.sql` — idempotent demo content, applied with `npm run db:seed`.
- `tests/database/` — pgTAP policy tests, run with `npm run test:db`.
