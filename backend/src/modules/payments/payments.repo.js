import { pool } from '../../db/pool.js';
import { runList } from '../../lib/listQuery.js';

const list = {
  select: `t.id, t.booking_id, t.amount, t.method, t.status, t.reference, t.created_at,
           u.first_name || ' ' || u.last_name AS customer, u.email AS customer_email, br.name || ' ' || m.name AS car`,
  from: `payments t JOIN bookings b ON b.id = t.booking_id JOIN users u ON u.id = b.user_id JOIN cars c ON c.id = b.car_id
         JOIN car_models m ON m.id = c.model_id JOIN brands br ON br.id = m.brand_id`,
  search: "concat_ws(' ', '#' || t.booking_id, t.reference, u.first_name, u.last_name, u.email, br.name, m.name)",
  filters: {
    method: 't.method = ?', status: 't.status = ?', from: 't.created_at >= ?::date', to: "t.created_at < ?::date + interval '1 day'",
    minAmount: 't.amount >= ?::numeric', maxAmount: 't.amount <= ?::numeric',
  },
  sorts: { created_at: 't.created_at', amount: 't.amount' },
  defaultSort: 'created_at',
  defaultOrder: 'desc',
};

export const paymentsRepo = {
  list: (query) => runList(pool, list, query),
  findById: async (id, db = pool) => (await db.query(`SELECT ${list.select} FROM ${list.from} WHERE t.id = $1`, [id])).rows[0],
  balance: async (bookingId, db) => (await db.query('SELECT total - paid AS due FROM booking_details WHERE id = $1', [bookingId])).rows[0].due,
  insert: async (p, by, db) =>
    (await db.query(
      'INSERT INTO payments (booking_id, amount, method, reference, created_by, updated_by) VALUES ($1,$2,$3,$4,$5,$5) RETURNING id',
      [p.booking_id, p.amount, p.method, p.reference ?? null, by],
    )).rows[0].id,
  refund: async (id, by, db) =>
    (await db.query("UPDATE payments SET status = 'refunded', updated_by = $2 WHERE id = $1 AND status = 'completed'", [id, by])).rowCount,
};
