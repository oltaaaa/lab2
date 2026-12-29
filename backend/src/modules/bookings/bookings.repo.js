import { pool } from '../../db/pool.js';
import { runList } from '../../lib/listQuery.js';

const list = {
  select: `t.id, t.user_id, t.car_id, t.start_date, t.end_date, t.status, t.days, t.daily_rate, t.insurance_rate, t.discount_percent,
           t.subtotal, t.total, t.paid, t.notes, t.created_at,
           u.first_name || ' ' || u.last_name AS customer, u.email AS customer_email, u.phone AS customer_phone,
           b.name || ' ' || m.name AS car, c.plate_number, c.color, cat.name AS category,
           (SELECT f.file_path FROM files f WHERE f.entity = 'car' AND f.entity_id = c.id ORDER BY f.id LIMIT 1) AS photo,
           pl.name AS pickup_location, dl.name AS dropoff_location, ip.name AS insurance_plan, pr.code AS promo_code,
           EXISTS (SELECT 1 FROM reviews r WHERE r.booking_id = t.id) AS reviewed`,
  from: `booking_details t JOIN users u ON u.id = t.user_id JOIN cars c ON c.id = t.car_id
         JOIN car_models m ON m.id = c.model_id JOIN brands b ON b.id = m.brand_id JOIN car_categories cat ON cat.id = m.category_id
         JOIN locations pl ON pl.id = t.pickup_location_id JOIN locations dl ON dl.id = t.dropoff_location_id
         LEFT JOIN insurance_plans ip ON ip.id = t.insurance_plan_id LEFT JOIN promotions pr ON pr.id = t.promotion_id`,
  search: "concat_ws(' ', '#' || t.id, u.first_name, u.last_name, u.email, b.name, m.name, c.plate_number, pl.city)",
  filters: {
    status: 't.status = ?', carId: 't.car_id = ?::int', locationId: 't.pickup_location_id = ?::int',
    from: 't.start_date >= ?::date', to: 't.start_date <= ?::date',
    minTotal: 't.total >= ?::numeric', maxTotal: 't.total <= ?::numeric',
    unpaid: "((t.paid < t.total AND t.status <> 'cancelled') = ?::boolean)",
  },
  sorts: { created_at: 't.created_at', start_date: 't.start_date', total: 't.total', status: 't.status', customer: 'u.last_name' },
  defaultSort: 'created_at',
  defaultOrder: 'desc',
};

export const bookingsRepo = {
  list: (query, userId) => runList(pool, list, query, userId ? [['t.user_id = ?', userId]] : []),

  async findById(id, db = pool) {
    const { rows } = await db.query(
      `SELECT ${list.select},
         COALESCE((SELECT json_agg(json_build_object('name', e.name, 'quantity', be.quantity, 'price_per_day', be.price_per_day) ORDER BY e.name)
                   FROM booking_extras be JOIN extras e ON e.id = be.extra_id WHERE be.booking_id = t.id), '[]') AS extras,
         COALESCE((SELECT json_agg(json_build_object('old_status', h.old_status, 'new_status', h.new_status, 'note', h.note, 'created_at', h.created_at) ORDER BY h.id)
                   FROM booking_status_history h WHERE h.booking_id = t.id), '[]') AS history,
         COALESCE((SELECT json_agg(json_build_object('id', p.id, 'amount', p.amount, 'method', p.method, 'status', p.status, 'reference', p.reference, 'created_at', p.created_at) ORDER BY p.id)
                   FROM payments p WHERE p.booking_id = t.id), '[]') AS payments
       FROM ${list.from} WHERE t.id = $1`,
      [id],
    );
    return rows[0];
  },

  /** Locks the booking row until the transaction ends. */
  async lock(id, db) {
    const { rows } = await db.query('SELECT id, user_id, car_id, status, start_date FROM bookings WHERE id = $1 FOR UPDATE', [id]);
    return rows[0];
  },

  /** Locks the car so its price and status cannot change while it is being booked. */
  async lockCar(id, db) {
    const { rows } = await db.query('SELECT id, daily_rate, status FROM cars WHERE id = $1 FOR SHARE', [id]);
    return rows[0];
  },

  async findInsurance(id, db) {
    return (await db.query('SELECT id, price_per_day FROM insurance_plans WHERE id = $1', [id])).rows[0];
  },
  async findExtras(ids, db) {
    return (await db.query('SELECT id, price_per_day FROM extras WHERE id = ANY($1)', [ids])).rows;
  },

  async insert(b, by, db) {
    const { rows } = await db.query(
      `INSERT INTO bookings (user_id, car_id, pickup_location_id, dropoff_location_id, insurance_plan_id, promotion_id,
         start_date, end_date, status, daily_rate, insurance_rate, discount_percent, notes, created_by, updated_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14) RETURNING id`,
      [b.user_id, b.car_id, b.pickup_location_id, b.dropoff_location_id, b.insurance_plan_id ?? null, b.promotion_id ?? null,
        b.start_date, b.end_date, b.status, b.daily_rate, b.insurance_rate, b.discount_percent, b.notes ?? null, by],
    );
    return rows[0].id;
  },

  insertExtra: (bookingId, e, by, db) =>
    db.query('INSERT INTO booking_extras (booking_id, extra_id, quantity, price_per_day, created_by) VALUES ($1,$2,$3,$4,$5)', [bookingId, e.id, e.quantity, e.price_per_day, by]),

  setStatus: (id, status, by, db) => db.query('UPDATE bookings SET status = $2, updated_by = $3 WHERE id = $1', [id, status, by]),

  addHistory: (id, oldStatus, newStatus, note, by, db) =>
    db.query('INSERT INTO booking_status_history (booking_id, old_status, new_status, note, created_by) VALUES ($1,$2,$3,$4,$5)', [id, oldStatus, newStatus, note ?? null, by]),
};
