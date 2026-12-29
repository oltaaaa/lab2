import { pool } from '../../db/pool.js';

const SELECT = `SELECT m.id, m.customer_id, m.sender_id, m.body, m.read_at, m.created_at, u.first_name AS sender_name
  FROM messages m JOIN users u ON u.id = m.sender_id`;

export const messagesRepo = {
  thread: async (customerId) => (await pool.query(`SELECT * FROM (${SELECT} WHERE m.customer_id = $1 ORDER BY m.id DESC LIMIT 200) x ORDER BY id`, [customerId])).rows,

  async insert(customerId, senderId, body) {
    const { rows } = await pool.query('INSERT INTO messages (customer_id, sender_id, body, created_by) VALUES ($1, $2, $3, $2) RETURNING id', [customerId, senderId, body]);
    return (await pool.query(`${SELECT} WHERE m.id = $1`, [rows[0].id])).rows[0];
  },

  /** fromCustomer = true marks what the customer wrote as read (staff opened the thread), and the reverse. */
  markRead: (customerId, fromCustomer) =>
    pool.query('UPDATE messages SET read_at = now() WHERE customer_id = $1 AND read_at IS NULL AND (sender_id = customer_id) = $2', [customerId, fromCustomer]),

  threads: async () =>
    (await pool.query(
      `SELECT u.id AS customer_id, u.first_name || ' ' || u.last_name AS customer, last.body AS last_message, last.created_at,
              (SELECT count(*) FROM messages x WHERE x.customer_id = u.id AND x.sender_id = u.id AND x.read_at IS NULL) AS unread
       FROM users u JOIN LATERAL (SELECT body, created_at FROM messages WHERE customer_id = u.id ORDER BY id DESC LIMIT 1) last ON TRUE
       ORDER BY last.created_at DESC LIMIT 200`,
    )).rows,
};
