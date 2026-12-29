import { pool } from '../../db/pool.js';

export const favoritesRepo = {
  carIds: async (userId) => (await pool.query('SELECT car_id FROM favorites WHERE user_id = $1 ORDER BY id DESC', [userId])).rows.map((r) => r.car_id),
  add: (userId, carId) => pool.query('INSERT INTO favorites (user_id, car_id, created_by) VALUES ($1, $2, $1) ON CONFLICT (user_id, car_id) DO NOTHING', [userId, carId]),
  remove: (userId, carId) => pool.query('DELETE FROM favorites WHERE user_id = $1 AND car_id = $2', [userId, carId]),
};
