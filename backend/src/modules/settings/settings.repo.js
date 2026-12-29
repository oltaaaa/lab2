import { pool } from '../../db/pool.js';

export const settingsRepo = {
  list: async () => (await pool.query('SELECT id, key, value, description, updated_at FROM settings ORDER BY key')).rows,
  update: async (key, value, by) =>
    (await pool.query('UPDATE settings SET value = $2, updated_by = $3 WHERE key = $1 RETURNING id, key, value, description, updated_at', [key, value, by])).rows[0],
};
