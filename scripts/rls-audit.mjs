#!/usr/bin/env node
/**
 * Print the live RLS inventory as Markdown for `docs/rls-audit.md`.
 * Reads the hosted database named by SUPABASE_DB_URL / .env.supabase.local.
 *
 *   node scripts/rls-audit.mjs
 */
import pg from "pg";

import { readDbUrl } from "./db-url.mjs";

const client = new pg.Client({ connectionString: await readDbUrl() });
await client.connect();

const tables = await client.query(`
  select c.relname as table_name,
         c.relrowsecurity as rls,
         (select count(*)::int
            from pg_policies p
           where p.schemaname = 'public' and p.tablename = c.relname) as policies
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relkind = 'r'
   order by c.relname
`);

const policies = await client.query(`
  select tablename, policyname, cmd, roles::text as roles, qual, with_check
    from pg_policies
   where schemaname = 'public'
   order by tablename, policyname
`);

const escape = (value) =>
  String(value ?? "—")
    .replaceAll("|", "\\|")
    .replaceAll("\n", " ");

console.log("### Tables\n");
console.log("| Table | RLS | Policies |");
console.log("| --- | --- | --- |");
for (const row of tables.rows) {
  console.log(`| \`${row.table_name}\` | ${row.rls ? "on" : "**OFF**"} | ${row.policies} |`);
}

console.log("\n### Policies\n");
console.log("| Table | Policy | Command | Roles | USING | WITH CHECK |");
console.log("| --- | --- | --- | --- | --- | --- |");
for (const row of policies.rows) {
  console.log(
    `| \`${row.tablename}\` | \`${row.policyname}\` | ${row.cmd} | ${escape(row.roles)} | \`${escape(row.qual)}\` | \`${escape(row.with_check)}\` |`,
  );
}

await client.end();
