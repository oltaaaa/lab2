import { pool } from '../../db/pool.js';

export const authRepo = {
  async findCredentials(email) {
    const { rows } = await pool.query('SELECT id, password_hash, is_active FROM users WHERE lower(email) = $1', [email]);
    return rows[0];
  },

  async findContext(userId) {
    const { rows } = await pool.query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.is_active,
              (SELECT f.file_path FROM files f WHERE f.entity = 'user' AND f.entity_id = u.id ORDER BY f.id DESC LIMIT 1) AS avatar,
              COALESCE(array_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL), '{}') AS roles,
              COALESCE(array_agg(DISTINCT p.name) FILTER (WHERE p.name IS NOT NULL), '{}') AS permissions
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       LEFT JOIN role_permissions rp ON rp.role_id = r.id
       LEFT JOIN permissions p ON p.id = rp.permission_id
       WHERE u.id = $1 GROUP BY u.id`,
      [userId],
    );
    return rows[0];
  },

  insertToken: (userId, hash, expiresAt) =>
    pool.query('INSERT INTO refresh_tokens (user_id, token_hash, expires_at, created_by) VALUES ($1, $2, $3, $1)', [userId, hash, expiresAt]),

  /** Atomic: only one request can revoke (use) a token. */
  async revokeActive(hash) {
    const { rows } = await pool.query(
      `UPDATE refresh_tokens SET revoked_at = now()
       WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now() RETURNING user_id`,
      [hash],
    );
    return rows[0];
  },

  async findRevoked(hash) {
    const { rows } = await pool.query(
      `SELECT user_id, revoked_at > now() - interval '10 seconds' AS just_rotated
       FROM refresh_tokens WHERE token_hash = $1 AND revoked_at IS NOT NULL AND expires_at > now()`,
      [hash],
    );
    return rows[0];
  },

  deleteToken: (hash) => pool.query('DELETE FROM refresh_tokens WHERE token_hash = $1', [hash]),
  deleteAllForUser: (userId, db = pool) => db.query('DELETE FROM refresh_tokens WHERE user_id = $1', [userId]),
  deleteExpired: () => pool.query('DELETE FROM refresh_tokens WHERE expires_at < now()'),
};
