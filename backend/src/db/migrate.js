import { readdir, readFile } from 'node:fs/promises';
import { withTransaction } from './pool.js';

const dir = new URL('./migrations/', import.meta.url);

/** Applies every .sql file in /migrations once, in name order. */
export async function migrate() {
  await withTransaction(async (db) => {
    await db.query('SELECT pg_advisory_xact_lock(424242)');
    await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ DEFAULT now())');
    const { rows } = await db.query('SELECT name FROM schema_migrations');
    const done = new Set(rows.map((r) => r.name));
    for (const file of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
      if (done.has(file)) continue;
      await db.query(await readFile(new URL(file, dir), 'utf8'));
      await db.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      console.log('Applied migration', file);
    }
  });
}
