#!/usr/bin/env node
/**
 * Apply supabase/seed.sql to the database in SUPABASE_DB_URL.
 *
 * `supabase db push --include-seed` only seeds while it is applying new
 * migrations, so edits to the seed never reach an already-migrated database.
 * The seed is idempotent; this script makes re-running it a one-liner.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import pg from "pg";

import { readDbUrl, root } from "./db-url.mjs";

const client = new pg.Client({
  connectionString: await readDbUrl(),
  ssl: { rejectUnauthorized: false },
});

try {
  await client.connect();
  await client.query(await readFile(join(root, "supabase", "seed.sql"), "utf8"));
  const { rows } = await client.query(
    `select
       (select count(*) from public.profiles) as profiles,
       (select count(*) from public.tips) as tips,
       (select count(*) from public.guide_steps) as steps`,
  );
  console.log(`seed applied: ${JSON.stringify(rows[0])}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
