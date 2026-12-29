import { pool, withTransaction } from '../../db/pool.js';
import { runList } from '../../lib/listQuery.js';

const COLUMNS = ['model_id', 'location_id', 'plate_number', 'vin', 'year', 'color', 'mileage', 'transmission', 'fuel_type', 'daily_rate', 'status', 'is_featured', 'description'];

const list = {
  select: `t.id, t.model_id, t.location_id, t.plate_number, t.year, t.color, t.mileage, t.transmission, t.fuel_type,
           t.daily_rate, t.status, t.is_featured, t.created_at,
           b.id AS brand_id, b.name AS brand, m.name AS model, m.seats, m.doors, c.name AS category, c.id AS category_id,
           l.name AS location, l.city,
           (SELECT f.file_path FROM files f WHERE f.entity = 'car' AND f.entity_id = t.id ORDER BY f.id LIMIT 1) AS photo,
           rating.average AS rating, COALESCE(rating.total, 0) AS reviews_count`,
  from: `cars t JOIN car_models m ON m.id = t.model_id JOIN brands b ON b.id = m.brand_id
         JOIN car_categories c ON c.id = m.category_id JOIN locations l ON l.id = t.location_id
         LEFT JOIN LATERAL (
           SELECT round(avg(r.rating), 1) AS average, count(*) AS total
           FROM reviews r JOIN bookings bk ON bk.id = r.booking_id WHERE bk.car_id = t.id AND r.is_approved
         ) rating ON TRUE`,
  search: "concat_ws(' ', b.name, m.name, c.name, l.city, l.name, t.color, t.fuel_type, t.year::text, t.plate_number, t.description)",
  filters: {
    brandId: 'b.id = ?::int', categoryId: 'c.id = ?::int', locationId: 'l.id = ?::int',
    transmission: 't.transmission = ?', fuelType: 't.fuel_type = ?', status: 't.status = ?',
    minPrice: 't.daily_rate >= ?::numeric', maxPrice: 't.daily_rate <= ?::numeric',
    minSeats: 'm.seats >= ?::int', minYear: 't.year >= ?::int', featured: 't.is_featured = ?::boolean',
    featureId: 'EXISTS (SELECT 1 FROM car_features cf WHERE cf.car_id = t.id AND cf.feature_id = ?::int)',
  },
  sorts: { daily_rate: 't.daily_rate', year: 't.year', created_at: 't.created_at', brand: 'b.name', rating: 'rating.average', mileage: 't.mileage' },
  defaultSort: 'created_at',
  defaultOrder: 'desc',
};

async function setFeatures(db, carId, ids, by) {
  await db.query('DELETE FROM car_features WHERE car_id = $1', [carId]);
  await db.query('INSERT INTO car_features (car_id, feature_id, created_by) SELECT $1, unnest($2::int[]), $3', [carId, [...new Set(ids)], by]);
}

export const carsRepo = {
  list(query, { includeRetired, from, to }) {
    const scope = [];
    if (!includeRetired) scope.push(["t.status <> 'retired'"]);
    if (from && to) {
      scope.push([
        `t.status = 'available' AND NOT EXISTS (SELECT 1 FROM bookings x WHERE x.car_id = t.id
           AND x.status IN ('pending', 'confirmed', 'active') AND daterange(x.start_date, x.end_date, '[]') && daterange(?::date, ?::date, '[]'))`,
        from, to,
      ]);
    }
    return runList(pool, list, query, scope);
  },

  async findById(id, db = pool) {
    const { rows } = await db.query(
      `SELECT ${list.select}, t.vin, t.description,
         COALESCE((SELECT json_agg(json_build_object('id', f.id, 'name', f.name) ORDER BY f.name)
                   FROM car_features cf JOIN features f ON f.id = cf.feature_id WHERE cf.car_id = t.id), '[]') AS features,
         COALESCE((SELECT json_agg(json_build_object('id', f.id, 'url', f.file_path) ORDER BY f.id)
                   FROM files f WHERE f.entity = 'car' AND f.entity_id = t.id), '[]') AS photos
       FROM ${list.from} WHERE t.id = $1`,
      [id],
    );
    return rows[0];
  },

  /** Dates that can no longer be booked, for the calendar in the booking form. */
  async busyRanges(id) {
    const { rows } = await pool.query(
      `SELECT start_date, end_date FROM bookings
       WHERE car_id = $1 AND status IN ('pending', 'confirmed', 'active') AND end_date >= current_date ORDER BY start_date`,
      [id],
    );
    return rows;
  },

  create: (data, by) =>
    withTransaction(async (db) => {
      const cols = COLUMNS.filter((c) => data[c] !== undefined);
      const { rows } = await db.query(
        `INSERT INTO cars (${[...cols, 'created_by', 'updated_by'].join(', ')})
         VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}, $${cols.length + 1}, $${cols.length + 1}) RETURNING id`,
        [...cols.map((c) => data[c]), by],
      );
      if (data.feature_ids) await setFeatures(db, rows[0].id, data.feature_ids, by);
      return carsRepo.findById(rows[0].id, db);
    }),

  update: (id, data, by) =>
    withTransaction(async (db) => {
      const cols = COLUMNS.filter((c) => data[c] !== undefined);
      await db.query(
        `UPDATE cars SET ${cols.map((c, i) => `${c} = $${i + 3}, `).join('')} updated_by = $2 WHERE id = $1`,
        [id, by, ...cols.map((c) => data[c])],
      );
      if (data.feature_ids) await setFeatures(db, id, data.feature_ids, by);
      return carsRepo.findById(id, db);
    }),

  /** Moves a car between available and maintenance; a retired car is never changed. */
  setMaintenance: (id, inMaintenance, by, db) =>
    db.query(
      'UPDATE cars SET status = $2, updated_by = $4 WHERE id = $1 AND status = $3',
      [id, inMaintenance ? 'maintenance' : 'available', inMaintenance ? 'available' : 'maintenance', by],
    ),
};
