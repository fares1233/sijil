#!/usr/bin/env node
/**
 * Put the demo data back after a visitor has changed something.
 *
 * It runs the two SQL files the project already has, in order:
 *   supabase/reset.sql   clears the records, keeps the accounts
 *   supabase/seed.sql    refills 40 clients and 600 requests
 *
 * With SUPABASE_DB_URL set (the project's connection string, from
 * Supabase -> Project settings -> Database), it pipes both files through psql.
 * Without it, it prints the two files to paste into the SQL editor, which does
 * the same thing by hand.
 *
 * No service_role key is used or needed: a direct database connection is the
 * only way to clear the audit log, which has no delete policy by design.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const FILES = ['supabase/reset.sql', 'supabase/seed.sql'];
const url = process.env.SUPABASE_DB_URL;

for (const file of FILES) {
  if (!existsSync(file)) {
    console.error(`Missing ${file}. Run this from the project root.`);
    process.exit(1);
  }
}

if (!url) {
  console.log('No SUPABASE_DB_URL set, so nothing was run. Two ways to reset:');
  console.log('');
  console.log('  1. Supabase -> SQL editor: paste supabase/reset.sql, run it,');
  console.log('     then paste supabase/seed.sql and run it.');
  console.log('');
  console.log('  2. Or set the connection string and run this again:');
  console.log('     SUPABASE_DB_URL="postgresql://postgres:...@db.<project>.supabase.co:5432/postgres" npm run demo:reset');
  process.exit(0);
}

const psql = spawnSync('psql', ['--version'], { encoding: 'utf8' });
if (psql.error) {
  console.error('psql is not installed. Paste the two files into the Supabase SQL editor instead.');
  process.exit(1);
}

for (const file of FILES) {
  console.log(`Running ${file}...`);
  const result = spawnSync('psql', [url, '-v', 'ON_ERROR_STOP=1', '-q', '-f', file], {
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    console.error(`\n${file} failed. Nothing after it ran. Fix the error above and run again.`);
    process.exit(result.status ?? 1);
  }
}

console.log('\nDemo data is back: 40 clients, 600 requests, an empty audit log.');
