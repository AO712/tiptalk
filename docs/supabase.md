# Supabase

Supabase is the backend: Postgres, auth, and storage. Phase 00 ships only the client scaffold — no tables, no auth flows.

## Create the project

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Copy **Project URL** and the **anon public** key from Project Settings → API.
3. Put them in `.env.local` (never commit this file):

```
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

4. Restart Metro — Expo inlines `EXPO_PUBLIC_*` at build time.

## Keys and safety

- The **anon key** is public by design. Every table is protected by Row Level Security, so the key grants only what policies allow.
- The **service-role key** bypasses RLS. It must never appear in this repository, in `.env.local` names prefixed `EXPO_PUBLIC_`, or in any client bundle.
- No real keys go in `.env.example` or any tracked file. `.gitignore` excludes `.env` and `.env.*` while allowing `.env.example`.

## Client

`src/lib/supabase/client.ts` exposes `getSupabase()`:

- lazily created on first call, so the app boots without env vars;
- sessions persisted through AsyncStorage and refreshed automatically;
- typed with the generated database types once Phase 01 lands.

## Local development (Phase 01)

Phase 01 adds the schema, so these commands become the loop:

```bash
npx supabase start        # requires Docker
npx supabase db reset     # apply migrations + seed from scratch
npx supabase test db      # run pgTAP policy tests
```

Migrations are append-only files in `supabase/migrations/`, seeds in `supabase/seed.sql`.

## Access rules

Row Level Security is mandatory on every table. A migration without policies is incomplete.

- Visitors may `select` published content (`tips`, `guide_steps`, `categories`, `profiles`) and nothing else.
- Members may insert/update/delete their own rows; likes and bookmarks are own-row only.
- No table is ever readable by another Member's private rows (bookmarks).

Policy tests are required in Phase 01; the policy inventory lives in the phase summary. Never weaken RLS to unblock a feature — fix the policy or change the design.
