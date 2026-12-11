#!/usr/bin/env node
/**
 * Shared database URL resolution for the db-* scripts.
 *
 * SUPABASE_DB_URL wins; otherwise .env.supabase.local (the developer file) and
 * then .env.local are checked. Values may be quoted.
 */
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export async function readDbUrl() {
  if (process.env.SUPABASE_DB_URL) return process.env.SUPABASE_DB_URL;

  for (const file of [".env.supabase.local", ".env.local"]) {
    const text = await readFile(join(root, file), "utf8").catch(() => "");
    const match = text.match(/^\s*SUPABASE_DB_URL\s*=\s*(.+)$/m);
    if (match) return match[1].trim().replace(/^["']|["']$/g, "");
  }

  throw new Error(
    "SUPABASE_DB_URL is not set. Add it to .env.supabase.local or export it before running.",
  );
}
