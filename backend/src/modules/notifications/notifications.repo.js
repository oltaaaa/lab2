import { pool } from '../../db/pool.js';
import { runList } from '../../lib/listQuery.js';

const list = {
  select: 't.id, t.type, t.title, t.message, t.is_read, t.created_at',
  from: 'notifications t',
  search: "concat_ws(' ', t.title, t.message)",
  filters: { isRead: 't.is_read = ?::boolean', type: 't.type = ?' },
  sorts: { created_at: 't.created_at' },
  defaultSort: 'created_at',
  defaultOrder: 'desc',
};

export const notificationsRepo = {
  list: (userId, query) => runList(pool, list, query, [['t.user_id = ?', userId]]),
  unreadCount: async (userId) => (await pool.query('SELECT count(*) AS n FROM notifications WHERE user_id = $1 AND NOT is_read', [userId])).rows[0].n,
  insertMany: async (userIds, n) =>
    (await pool.query(
      `INSERT INTO notifications (user_id, type, title, message) SELECT unnest($1::int[]), $2, $3, $4
       RETURNING id, user_id, type, title, message, is_read, created_at`,
      [userIds, n.type, n.title, n.message],
    )).rows,
  markRead: async (id, userId) => (await pool.query('UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2', [id, userId])).rowCount,
  markAllRead: (userId) => pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND NOT is_read', [userId]),
};
