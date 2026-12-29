import { pool, withTransaction } from '../../db/pool.js';
import { runList } from '../../lib/listQuery.js';

const list = {
  select: `t.id, t.first_name, t.last_name, t.email, t.phone, t.is_active, t.created_at,
           ARRAY(SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = t.id ORDER BY r.name) AS roles,
           (SELECT count(*) FROM bookings b WHERE b.user_id = t.id) AS bookings_count`,
  from: 'users t',
  search: "concat_ws(' ', t.first_name, t.last_name, t.email, t.phone)",
  filters: {
    isActive: 't.is_active = ?::boolean',
    role: 'EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = t.id AND r.name = ?)',
    from: 't.created_at >= ?::date',
    to: "t.created_at < ?::date + interval '1 day'",
  },
  sorts: { created_at: 't.created_at', first_name: 't.first_name', last_name: 't.last_name', email: 't.email' },
  defaultSort: 'created_at',
  defaultOrder: 'desc',
  maxLimit: 10000,
};

async function setRoles(db, userId, roleNames, by) {
  await db.query('DELETE FROM user_roles WHERE user_id = $1', [userId]);
  await db.query('INSERT INTO user_roles (user_id, role_id, created_by) SELECT $1, id, $3 FROM roles WHERE name = ANY($2)', [userId, roleNames, by]);
}

export const usersRepo = {
  list: (query) => runList(pool, list, query),

  async findById(id, db = pool) {
    const { rows } = await db.query(`SELECT ${list.select} FROM users t WHERE t.id = $1`, [id]);
    return rows[0];
  },

  async findPasswordHash(id) {
    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [id]);
    return rows[0]?.password_hash;
  },

  create: (data, roleNames, by) =>
    withTransaction(async (db) => {
      const { rows } = await db.query(
        `INSERT INTO users (first_name, last_name, email, phone, password_hash, created_by, updated_by)
         VALUES ($1, $2, $3, $4, $5, $6, $6) RETURNING id`,
        [data.first_name, data.last_name, data.email, data.phone ?? null, data.password_hash, by],
      );
      await setRoles(db, rows[0].id, roleNames, by);
      return usersRepo.findById(rows[0].id, db);
    }),

  /** `guard(db)` runs after the change but before COMMIT; if it throws, everything is undone. */
  update: (id, data, by, guard) =>
    withTransaction(async (db) => {
      if (guard) await db.query("SELECT pg_advisory_xact_lock(hashtext('admin-guard'))");
      const cols = ['first_name', 'last_name', 'email', 'phone', 'is_active', 'password_hash'].filter((c) => data[c] !== undefined);
      await db.query(
        `UPDATE users SET ${cols.map((c, i) => `${c} = $${i + 3}, `).join('')} updated_by = $2 WHERE id = $1`,
        [id, by, ...cols.map((c) => data[c])],
      );
      if (data.roles) await setRoles(db, id, data.roles, by);
      if (guard) await guard(db);
      return usersRepo.findById(id, db);
    }),

  async countActiveWithPermission(permission, db = pool) {
    const { rows } = await db.query(
      `SELECT count(DISTINCT u.id) AS n FROM users u
       JOIN user_roles ur ON ur.user_id = u.id JOIN role_permissions rp ON rp.role_id = ur.role_id
       JOIN permissions p ON p.id = rp.permission_id WHERE u.is_active AND p.name = $1`,
      [permission],
    );
    return rows[0].n;
  },

  async idsWithPermission(permission, db = pool) {
    const { rows } = await db.query(
      `SELECT DISTINCT u.id FROM users u
       JOIN user_roles ur ON ur.user_id = u.id JOIN role_permissions rp ON rp.role_id = ur.role_id
       JOIN permissions p ON p.id = rp.permission_id WHERE u.is_active AND p.name = $1`,
      [permission],
    );
    return rows.map((r) => r.id);
  },

  async existingRoles(names) {
    const { rows } = await pool.query('SELECT name FROM roles WHERE name = ANY($1)', [names]);
    return rows.map((r) => r.name);
  },
};
