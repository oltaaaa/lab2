import { pool, withTransaction } from '../../db/pool.js';

export const dataTransferRepo = {
  readAll: async (d) => (await pool.query(d.sql ?? `SELECT ${d.columns.join(', ')} FROM ${d.table} ORDER BY name`)).rows,

  /** All rows or none: one error undoes the whole import. */
  upsertAll: (d, rows, by) =>
    withTransaction(async (db) => {
      let created = 0;
      const update = d.columns.filter((c) => c !== 'name').map((c) => `${c} = excluded.${c}, `).join('');
      for (const row of rows) {
        const result = await db.query(
          `INSERT INTO ${d.table} (${d.columns.join(', ')}, created_by, updated_by)
           VALUES (${d.columns.map((_, i) => `$${i + 1}`).join(', ')}, $${d.columns.length + 1}, $${d.columns.length + 1})
           ON CONFLICT (name) DO UPDATE SET ${update} updated_by = excluded.updated_by
           RETURNING (xmax = 0) AS is_new`,
          [...d.columns.map((c) => row[c] ?? null), by],
        );
        if (result.rows[0].is_new) created += 1;
      }
      return { total: rows.length, created, updated: rows.length - created };
    }),
};
