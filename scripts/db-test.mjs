#!/usr/bin/env node
/**
 * pgTAP runner without Docker.
 *
 * `supabase test db` shells out to the `supabase/pg_prove` container, so it
 * cannot run on a machine without Docker. This script runs the very same
 * `supabase/tests/database/*.sql` files through pgTAP directly against the
 * database in SUPABASE_DB_URL.
 *
 * Each test file is expected to manage its own transaction (begin … rollback)
 * and to end with `select * from finish()`. pgTAP returns TAP lines as result
 * rows (and, from some versions, as NOTICEs); we read both and exit non-zero
 * on any failure.
 */
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const testsDir = join(root, "supabase", "tests", "database");

async function loadDbUrl() {
  if (process.env.SUPABASE_DB_URL) return process.env.SUPABASE_DB_URL;

  for (const file of [".env.supabase.local", ".env.local"]) {
    try {
      const text = await readFile(join(root, file), "utf8");
      const match = text.match(/^\s*SUPABASE_DB_URL\s*=\s*(.+)$/m);
      if (match) return match[1].trim().replace(/^["']|["']$/g, "");
    } catch {
      // file absent: try the next source
    }
  }

  throw new Error(
    "SUPABASE_DB_URL is not set. Add it to .env.supabase.local or export it before running.",
  );
}

const TAP_LINE = /^(ok|not ok)\s+\d+/;

function collectTap(text, lines) {
  for (const line of String(text ?? "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (TAP_LINE.test(trimmed) || trimmed.startsWith("#")) lines.push(trimmed);
  }
}

async function runFile(client, file) {
  const sql = await readFile(join(testsDir, file), "utf8");
  const lines = [];

  client.on("notice", (msg) => collectTap(msg.message, lines));
  let error;
  let results = [];
  try {
    results = await client.query(sql);
  } catch (cause) {
    error = cause;
    // The file's `begin` is still open and aborted; close it before the next file.
    try {
      await client.query("rollback");
    } catch {
      // nothing left to roll back
    }
  } finally {
    client.removeAllListeners("notice");
  }

  for (const result of results) {
    for (const row of result.rows ?? []) {
      for (const value of Object.values(row)) collectTap(value, lines);
    }
  }

  const passed = lines.filter((line) => line.startsWith("ok ")).length;
  const failed = lines.filter((line) => line.startsWith("not ok ")).length;

  return { file, lines, passed, failed, error };
}

async function main() {
  const dbUrl = await loadDbUrl();
  const client = new pg.Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
  await client.connect();

  // pgTAP lives in the extensions schema on Supabase; install it once.
  await client.query("create extension if not exists pgtap with schema extensions");
  await client.query("set client_min_messages to notice");

  // Persistent helpers (tests.create_member, tests.claims) live outside the
  // per-file transactions so every suite can use them.
  try {
    const setup = await readFile(join(root, "supabase", "tests", "setup.sql"), "utf8");
    await client.query(setup);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const files = (await readdir(testsDir)).filter((name) => name.endsWith(".sql")).sort();
  if (files.length === 0) throw new Error(`No test files found in ${testsDir}`);

  let totalPassed = 0;
  let totalFailed = 0;
  const failures = [];

  for (const file of files) {
    const result = await runFile(client, file);
    totalPassed += result.passed;
    totalFailed += result.failed;

    for (const line of result.lines) console.log(`  ${line}`);

    if (result.error) {
      failures.push(file);
      console.error(`  file error: ${result.error.message}`);
    } else if (result.failed > 0 || result.passed === 0) {
      failures.push(file);
    }

    const label = result.error || result.failed > 0 || result.passed === 0 ? "FAIL" : "PASS";
    console.log(`${label} ${file}\n`);
  }

  await client.end();

  console.log(`${files.length} files · ${totalPassed} passed · ${totalFailed} failed`);
  if (failures.length > 0) {
    console.error(`Failing files: ${failures.join(", ")}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
