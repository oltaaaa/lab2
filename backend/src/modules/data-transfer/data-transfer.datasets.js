import { createSchema as brand } from '../brands/brands.schema.js';
import { createSchema as category } from '../categories/categories.schema.js';
import { createSchema as extra } from '../extras/extras.schema.js';
import { createSchema as feature } from '../features/features.schema.js';
import { createSchema as insurance } from '../insurance/insurance.schema.js';
import { createSchema as location } from '../locations/locations.schema.js';

/**
 * Lists that can be exported; those with a `schema` can be imported too.
 * On import, a row whose `name` already exists updates that record.
 */
export const DATASETS = {
  brands: { label: 'Brands', table: 'brands', columns: ['name', 'country'], schema: brand, permission: 'cars.manage', clears: ['brands', 'cars'] },
  categories: { label: 'Categories', table: 'car_categories', columns: ['name', 'description'], schema: category, permission: 'cars.manage', clears: ['categories', 'cars'] },
  locations: { label: 'Locations', table: 'locations', columns: ['name', 'city', 'address', 'phone'], schema: location, permission: 'cars.manage', clears: ['locations', 'cars'] },
  features: { label: 'Car features', table: 'features', columns: ['name'], schema: feature, permission: 'cars.manage', clears: ['features', 'cars'] },
  extras: { label: 'Extras', table: 'extras', columns: ['name', 'description', 'price_per_day'], schema: extra, permission: 'cars.manage', clears: ['extras'] },
  insurance: { label: 'Insurance plans', table: 'insurance_plans', columns: ['name', 'description', 'price_per_day'], schema: insurance, permission: 'cars.manage', clears: ['insurance'] },
  cars: {
    label: 'Cars', permission: 'cars.manage',
    columns: ['plate_number', 'brand', 'model', 'category', 'year', 'color', 'mileage', 'transmission', 'fuel_type', 'daily_rate', 'status', 'location'],
    sql: `SELECT c.plate_number, b.name AS brand, m.name AS model, cat.name AS category, c.year, c.color, c.mileage, c.transmission, c.fuel_type, c.daily_rate, c.status, l.name AS location
          FROM cars c JOIN car_models m ON m.id = c.model_id JOIN brands b ON b.id = m.brand_id JOIN car_categories cat ON cat.id = m.category_id JOIN locations l ON l.id = c.location_id ORDER BY c.id`,
  },
  bookings: {
    label: 'Bookings', permission: 'bookings.manage',
    columns: ['id', 'customer', 'email', 'car', 'plate_number', 'start_date', 'end_date', 'days', 'status', 'total', 'paid'],
    sql: `SELECT d.id, u.first_name || ' ' || u.last_name AS customer, u.email, b.name || ' ' || m.name AS car, c.plate_number, d.start_date, d.end_date, d.days, d.status, d.total, d.paid
          FROM booking_details d JOIN users u ON u.id = d.user_id JOIN cars c ON c.id = d.car_id JOIN car_models m ON m.id = c.model_id JOIN brands b ON b.id = m.brand_id ORDER BY d.id`,
  },
  payments: {
    label: 'Payments', permission: 'payments.manage', columns: ['id', 'booking_id', 'amount', 'method', 'status', 'reference', 'created_at'],
    sql: 'SELECT id, booking_id, amount, method, status, reference, created_at FROM payments ORDER BY id',
  },
};
