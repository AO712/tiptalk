#!/usr/bin/env node
/**
 * Regenerate src/types/database.ts from the live database.
 *
 * Two things make this a script rather than a one-liner:
 *  - the CLI is invoked directly, not through a shell, so a database password
 *    containing shell characters is never mangled or echoed;
 *  - the output is written as raw UTF-8 without a BOM, which matters on Windows.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

function findCli() {
  const roots = [
    join(process.env.LOCALAPPDATA ?? "", "npm-cache", "_npx"),
    join(process.env.APPDATA ?? "", "npm-cache", "_npx"),
  ].filter((root) => root.length > 0 && !root.startsWith("npm-cache"));

  const stack = [...roots];
  while (stack.length > 0) {
    const dir = stack.pop();
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.name === "supabase.exe" || entry.name === "supabase") return full;
    }
  }

  throw new Error("Supabase CLI not found in the npx cache; run `npx supabase --version` once.");
}

function readDbUrl() {
  if (process.env.SUPABASE_DB_URL) return process.env.SUPABASE_DB_URL;

  try {
    const text = readFileSync(resolve(".env.supabase.local"), "utf8");
    const match = text.match(/^\s*SUPABASE_DB_URL\s*=\s*(.+)$/m);
    if (match) return match[1].trim().replace(/^["']|["']$/g, "");
  } catch {
    // fall through to the error below
  }

  throw new Error("SUPABASE_DB_URL is not set (expected in .env.supabase.local).");
}

const cli = findCli();
const output = execFileSync(
  cli,
  [
    "gen",
    "types",
    `--remote=${readDbUrl()}`,
    "--schema",
    "public",
    "--lang",
    "typescript",
    "--yes",
  ],
  { encoding: "utf8", maxBuffer: 32 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] },
);

mkdirSync("src/types", { recursive: true });
writeFileSync("src/types/database.ts", output);
console.log(`src/types/database.ts regenerated (${output.length} bytes)`);
