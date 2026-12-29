import pg from 'pg';
import { env } from '../config/env.js';

// Return DATE as 'YYYY-MM-DD', and NUMERIC / BIGINT as JS numbers
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1700, Number);
pg.types.setTypeParser(20, Number);

export const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 10 });
pool.on('error', (err) => console.error('Postgres pool error:', err.message));

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
