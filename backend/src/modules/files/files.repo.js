import { pool } from '../../db/pool.js';

export const filesRepo = {
  async insert(f, by) {
    const { rows } = await pool.query(
      `INSERT INTO files (entity, entity_id, filename, file_path, file_size, uploaded_by, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $6) RETURNING id, entity, entity_id, filename, file_path, file_size, created_at`,
      [f.entity, f.entityId, f.filename, f.path, f.size, by],
    );
    return rows[0];
  },
  async findFor(entity, entityId) {
    const { rows } = await pool.query(
      'SELECT id, filename, file_path, file_size, created_at FROM files WHERE entity = $1 AND entity_id = $2 ORDER BY id', [entity, entityId]);
    return rows;
  },
  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM files WHERE id = $1', [id]);
    return rows[0];
  },
  remove: (id) => pool.query('DELETE FROM files WHERE id = $1', [id]),
};
