import { pool } from '../../db/pool.js';

export const cmsRepo = {
  all: async () => (await pool.query('SELECT key, value FROM cms_contents')).rows,
  upsert: (key, value, by) =>
    pool.query(
      `INSERT INTO cms_contents (key, value, created_by, updated_by) VALUES ($1, $2, $3, $3)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by`,
      [key, JSON.stringify(value), by],
    ),
};
