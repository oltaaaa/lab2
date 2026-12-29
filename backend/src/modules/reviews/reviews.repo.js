import { pool } from '../../db/pool.js';
import { runList } from '../../lib/listQuery.js';

const list = {
  select: `t.id, t.booking_id, t.rating, t.comment, t.is_approved, t.created_at, b.car_id,
           u.first_name || ' ' || u.last_name AS customer, br.name || ' ' || m.name AS car`,
  from: `reviews t JOIN bookings b ON b.id = t.booking_id JOIN users u ON u.id = b.user_id JOIN cars c ON c.id = b.car_id
         JOIN car_models m ON m.id = c.model_id JOIN brands br ON br.id = m.brand_id`,
  search: "concat_ws(' ', t.comment, u.first_name, u.last_name, br.name, m.name)",
  filters: { rating: 't.rating = ?::int', minRating: 't.rating >= ?::int', isApproved: 't.is_approved = ?::boolean' },
  sorts: { created_at: 't.created_at', rating: 't.rating' },
  defaultSort: 'created_at',
  defaultOrder: 'desc',
};

export const reviewsRepo = {
  list: (query) => runList(pool, list, query),
  findById: async (id) => (await pool.query(`SELECT ${list.select} FROM ${list.from} WHERE t.id = $1`, [id])).rows[0],

  /** Public reviews show only the first name and last initial. */
  async listPublic(carId, limit) {
    const { rows } = await pool.query(
      `SELECT t.id, t.rating, t.comment, t.created_at, u.first_name || ' ' || left(u.last_name, 1) || '.' AS customer, br.name || ' ' || m.name AS car
       FROM ${list.from} WHERE t.is_approved AND ($1::int IS NULL OR b.car_id = $1) ORDER BY t.created_at DESC LIMIT $2`,
      [carId, limit],
    );
    return rows;
  },
  insert: async (r, by) =>
    (await pool.query('INSERT INTO reviews (booking_id, rating, comment, created_by, updated_by) VALUES ($1,$2,$3,$4,$4) RETURNING id', [r.booking_id, r.rating, r.comment ?? null, by])).rows[0].id,
  setApproved: (id, value, by) => pool.query('UPDATE reviews SET is_approved = $2, updated_by = $3 WHERE id = $1', [id, value, by]),
  remove: (id) => pool.query('DELETE FROM reviews WHERE id = $1', [id]),
};
