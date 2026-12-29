import { pool, withTransaction } from '../../db/pool.js';

const SELECT = `SELECT r.id, r.name, r.description, r.created_at,
  ARRAY(SELECT p.name FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = r.id ORDER BY p.name) AS permissions,
  (SELECT count(*) FROM user_roles ur WHERE ur.role_id = r.id) AS users_count
  FROM roles r`;

async function setPermissions(db, roleId, names, by) {
  await db.query('DELETE FROM role_permissions WHERE role_id = $1', [roleId]);
  await db.query('INSERT INTO role_permissions (role_id, permission_id, created_by) SELECT $1, id, $3 FROM permissions WHERE name = ANY($2)', [roleId, names, by]);
}

export const rolesRepo = {
  list: async () => (await pool.query(`${SELECT} ORDER BY r.id`)).rows,
  permissions: async () => (await pool.query('SELECT id, name, description FROM permissions ORDER BY name')).rows,
  findById: async (id, db = pool) => (await db.query(`${SELECT} WHERE r.id = $1`, [id])).rows[0],
  userIds: async (id) => (await pool.query('SELECT user_id FROM user_roles WHERE role_id = $1', [id])).rows.map((r) => r.user_id),

  create: (data, by) =>
    withTransaction(async (db) => {
      const { rows } = await db.query('INSERT INTO roles (name, description, created_by, updated_by) VALUES ($1, $2, $3, $3) RETURNING id', [data.name, data.description ?? null, by]);
      await setPermissions(db, rows[0].id, data.permissions, by);
      return rolesRepo.findById(rows[0].id, db);
    }),

  update: (id, data, by) =>
    withTransaction(async (db) => {
      await db.query('UPDATE roles SET name = COALESCE($2, name), description = COALESCE($3, description), updated_by = $4 WHERE id = $1', [id, data.name ?? null, data.description ?? null, by]);
      if (data.permissions) await setPermissions(db, id, data.permissions, by);
      return rolesRepo.findById(id, db);
    }),

  remove: (id) => pool.query('DELETE FROM roles WHERE id = $1', [id]),
};
