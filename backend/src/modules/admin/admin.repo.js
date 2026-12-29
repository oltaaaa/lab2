import { pool } from '../../db/pool.js';

const rows = async (sql) => (await pool.query(sql)).rows;

export const adminRepo = {
  totals: async () =>
    (await rows(`SELECT
      (SELECT count(*) FROM cars WHERE status <> 'retired') AS cars,
      (SELECT count(*) FROM cars WHERE status = 'maintenance') AS cars_in_maintenance,
      (SELECT count(DISTINCT car_id) FROM bookings WHERE status = 'active') AS cars_rented,
      (SELECT count(*) FROM users u WHERE u.is_active AND EXISTS (
         SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id AND r.name = 'User')) AS customers,
      (SELECT count(*) FROM bookings WHERE status = 'pending') AS pending_bookings,
      (SELECT COALESCE(sum(amount), 0) FROM payments WHERE status = 'completed' AND created_at >= date_trunc('month', now())) AS revenue_this_month,
      (SELECT COALESCE(sum(total - paid), 0) FROM booking_details WHERE status IN ('confirmed', 'active', 'completed') AND paid < total) AS unpaid`))[0],

  revenueByMonth: () =>
    rows(`SELECT to_char(month, 'YYYY-MM') AS month, COALESCE(sum(p.amount), 0) AS revenue
      FROM generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') month
      LEFT JOIN payments p ON p.status = 'completed' AND date_trunc('month', p.created_at) = month
      GROUP BY month ORDER BY month`),

  bookingsByStatus: () => rows('SELECT status, count(*) AS total FROM bookings GROUP BY status'),

  topCars: () =>
    rows(`SELECT c.id, br.name || ' ' || m.name AS car, c.plate_number, count(*) AS bookings, sum(b.total) AS value
      FROM booking_details b JOIN cars c ON c.id = b.car_id JOIN car_models m ON m.id = c.model_id JOIN brands br ON br.id = m.brand_id
      WHERE b.status <> 'cancelled' GROUP BY c.id, br.name, m.name ORDER BY bookings DESC, value DESC LIMIT 5`),
};
