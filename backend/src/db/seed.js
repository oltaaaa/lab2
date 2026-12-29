import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { withTransaction } from './pool.js';

const PERMISSIONS = {
  'dashboard.view': 'See the dashboard', 'users.manage': 'Manage users', 'roles.manage': 'Manage roles and permissions',
  'cars.manage': 'Manage cars and catalogs', 'bookings.manage': 'Manage bookings and promotions', 'payments.manage': 'Record payments',
  'maintenance.manage': 'Manage maintenance', 'reviews.moderate': 'Approve reviews', 'chat.support': 'Answer customer messages',
  'cms.manage': 'Edit website content', 'reports.view': 'Create reports', 'data.transfer': 'Import and export data',
  'audit.view': 'See the audit log', 'settings.manage': 'Change settings',
};
const ADMIN_ONLY = ['users.manage', 'roles.manage', 'audit.view', 'settings.manage'];

const SETTINGS = [
  ['company_name', 'DriveEasy', 'Name shown on the website'], ['currency', 'EUR', 'Three-letter currency code'],
  ['support_email', 'support@driveeasy.test', 'Contact address'], ['max_booking_days', '60', 'Longest rental in days'],
  ['auto_confirm_bookings', 'false', 'true = new bookings do not need approval'],
];

const CMS = {
  announcement: { enabled: true, text: 'Use code WELCOME10 for 10% off your first rental' },
  hero: { badge: 'Kosovo-wide car rental', title: 'The right car for every road', subtitle: 'Pick your dates, choose a car and collect it at the airport or in the city.', button_text: 'Find a car' },
  welcome: { title: 'Rent without surprises', text: 'You see the full price before you book. Changes and cancellations are free until pick-up, and our team answers in the live chat.' },
  steps: { title: 'How it works', items: [{ title: 'Choose', text: 'Search by date, place and price' }, { title: 'Book', text: 'Add insurance and extras' }, { title: 'Drive', text: 'Collect the keys and go' }] },
  cta: { title: 'Ready to go?', text: 'See which cars are free on your dates.', button_text: 'Browse cars' },
  about: { title: 'About DriveEasy', body: 'DriveEasy rents well-kept cars from four offices in Kosovo.\n\nEvery car is checked before each rental and serviced on schedule.' },
  footer: { text: 'DriveEasy. Lab Course 2 project.' },
  theme: { primary_color: '#0f766e', rounded: true },
  sections: { order: ['featured', 'categories', 'welcome', 'steps', 'reviews', 'locations', 'cta'].map((key) => ({ key, visible: true })) },
};

/** Fills an empty database. Runs once: it stops if roles already exist. */
export async function seed() {
  await withTransaction(async (db) => {
    await db.query('SELECT pg_advisory_xact_lock(424243)');
    if ((await db.query('SELECT 1 FROM roles LIMIT 1')).rowCount) return;
    if (!env.SEED_PASSWORD) throw new Error('Set SEED_PASSWORD in .env: it is the first password of the seeded accounts');

    const insert = async (table, row) => {
      const cols = Object.keys(row);
      const { rows } = await db.query(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`, Object.values(row));
      return rows[0].id;
    };

    // --- System data (always) ---
    const roles = {};
    for (const [name, description] of [['Admin', 'Full access'], ['Manager', 'Runs daily operations'], ['User', 'Customer']]) roles[name] = await insert('roles', { name, description });
    for (const [name, description] of Object.entries(PERMISSIONS)) {
      const permission_id = await insert('permissions', { name, description });
      await insert('role_permissions', { role_id: roles.Admin, permission_id });
      if (!ADMIN_ONLY.includes(name)) await insert('role_permissions', { role_id: roles.Manager, permission_id });
    }
    for (const [key, value, description] of SETTINGS) await insert('settings', { key, value, description });
    for (const [key, value] of Object.entries(CMS)) await insert('cms_contents', { key, value: JSON.stringify(value) });

    const password_hash = await bcrypt.hash(env.SEED_PASSWORD, 12);
    const addUser = async (first_name, last_name, email, role) => {
      const user_id = await insert('users', { first_name, last_name, email, password_hash, phone: '+383 44 000 000' });
      await insert('user_roles', { user_id, role_id: roles[role] });
      return user_id;
    };
    const admin = await addUser('Ada', 'Admin', 'admin@driveeasy.test', 'Admin');
    if (!env.SEED_DEMO) return;

    // --- Demo data ---
    await addUser('Mira', 'Manager', 'manager@driveeasy.test', 'Manager');
    const customers = [
      await addUser('Dion', 'Demo', 'user@driveeasy.test', 'User'),
      await addUser('Lira', 'Krasniqi', 'lira@driveeasy.test', 'User'),
      await addUser('Arben', 'Hoxha', 'arben@driveeasy.test', 'User'),
    ];

    const locations = [];
    for (const [name, city, address] of [
      ['Prishtina Airport', 'Prishtina', 'Adem Jashari International Airport'], ['Prishtina Center', 'Prishtina', 'Mother Teresa Boulevard 10'],
      ['Prizren Old Town', 'Prizren', 'Shadervan Square 3'], ['Peja Station', 'Peja', 'Station Street 5'],
    ]) locations.push(await insert('locations', { name, city, address, phone: '+383 38 000 000' }));

    const categories = {};
    for (const [name, description] of [['Economy', 'Small and cheap to run'], ['Compact', 'Easy to park, room for four'], ['SUV', 'Space and ground clearance'], ['Luxury', 'Comfort for special trips'], ['Van', 'For groups and luggage']]) categories[name] = await insert('car_categories', { name, description });
    const features = [];
    for (const name of ['Air conditioning', 'Bluetooth', 'Navigation', 'Parking sensors', 'Rear camera', 'Cruise control', 'Heated seats', 'Apple CarPlay']) features.push(await insert('features', { name }));
    const extras = [];
    for (const [name, description, price_per_day] of [['Child seat', 'For 9 to 36 kg', 4], ['GPS', 'With maps of the region', 5], ['Extra driver', 'One more person may drive', 6], ['Ski rack', 'Fits four pairs', 7]]) extras.push(await insert('extras', { name, description, price_per_day }));
    const plans = [];
    for (const [name, description, price_per_day] of [['Basic', 'Third-party liability', 5], ['Plus', 'Collision damage with a small excess', 10], ['Full', 'No excess, glass and tyres included', 18]]) plans.push(await insert('insurance_plans', { name, description, price_per_day }));
    await db.query("INSERT INTO promotions (code, description, discount_percent, valid_from, valid_to) VALUES ('WELCOME10', '10% off', 10, current_date - 30, current_date + 365), ('WEEKEND20', 'Expired example', 20, current_date - 90, current_date - 30)");

    const brands = {};
    const cars = [];
    let n = 0;
    for (const [brand, country, model, category, seats, doors, year, color, transmission, fuel_type, daily_rate, is_featured] of [
      ['Volkswagen', 'Germany', 'Golf 8', 'Compact', 5, 5, 2022, 'Blue', 'manual', 'diesel', 38, true],
      ['Volkswagen', 'Germany', 'Polo', 'Economy', 5, 5, 2021, 'White', 'manual', 'petrol', 28, false],
      ['Volkswagen', 'Germany', 'Tiguan', 'SUV', 5, 5, 2023, 'Gray', 'automatic', 'diesel', 62, true],
      ['Audi', 'Germany', 'A4', 'Luxury', 5, 4, 2023, 'Black', 'automatic', 'diesel', 85, true],
      ['BMW', 'Germany', 'X5', 'SUV', 5, 5, 2024, 'White', 'automatic', 'hybrid', 140, true],
      ['Mercedes-Benz', 'Germany', 'Vito', 'Van', 9, 5, 2021, 'Silver', 'manual', 'diesel', 78, false],
      ['Toyota', 'Japan', 'Yaris', 'Economy', 5, 5, 2023, 'Red', 'automatic', 'hybrid', 32, true],
      ['Toyota', 'Japan', 'RAV4', 'SUV', 5, 5, 2022, 'Green', 'automatic', 'hybrid', 66, false],
      ['Skoda', 'Czechia', 'Octavia', 'Compact', 5, 5, 2022, 'Silver', 'manual', 'diesel', 42, false],
      ['Renault', 'France', 'Clio', 'Economy', 5, 5, 2020, 'Orange', 'manual', 'petrol', 25, false],
      ['Tesla', 'United States', 'Model 3', 'Luxury', 5, 4, 2024, 'Red', 'automatic', 'electric', 95, true],
      ['Dacia', 'Romania', 'Duster', 'SUV', 5, 5, 2021, 'Brown', 'manual', 'petrol', 40, false],
    ]) {
      brands[brand] ??= await insert('brands', { name: brand, country });
      const model_id = await insert('car_models', { brand_id: brands[brand], category_id: categories[category], name: model, seats, doors });
      const id = await insert('cars', {
        model_id, location_id: locations[n % 4], plate_number: `01-${100 + n * 37}-${String.fromCharCode(65 + n)}K`, year, color, transmission, fuel_type, daily_rate, is_featured,
        mileage: 12000 + n * 6300, description: `${brand} ${model} from ${year}, checked before every rental.`, created_by: admin,
      });
      for (let i = 0; i < 4; i++) await insert('car_features', { car_id: id, feature_id: features[(n + i) % features.length] });
      cars.push({ id, daily_rate });
      n += 1;
    }

    // [car, customer, starts in x days, length, status, rating, comment]
    for (const [car, customer, offset, length, status, rating, comment] of [
      [0, 0, -150, 5, 'completed', 5, 'Clean car and quick pick-up at the airport.'], [3, 1, -125, 3, 'completed', 4, 'Very comfortable. Return took a little long.'],
      [6, 2, -98, 7, 'completed', 5, 'Used almost no fuel for a whole week.'], [2, 0, -70, 4, 'completed', 5, 'Great in the mountains.'],
      [10, 1, -45, 2, 'completed', 4, null], [4, 2, -30, 3, 'completed', null, null], [8, 0, -14, 6, 'completed', null, null],
      [1, 2, -2, 5, 'active', null, null], [7, 1, 4, 6, 'confirmed', null, null], [5, 0, 9, 3, 'pending', null, null], [9, 2, -20, 2, 'cancelled', null, null],
    ]) {
      const { rows } = await db.query(
        `INSERT INTO bookings (user_id, car_id, pickup_location_id, dropoff_location_id, insurance_plan_id, start_date, end_date, status, daily_rate, insurance_rate, created_by, created_at)
         VALUES ($1, $2, $3, $3, $4, current_date + $5::int, current_date + $5::int + $6::int, $7, $8, 10, $1, LEAST(now(), now() + make_interval(days => $5::int - 3))) RETURNING id`,
        [customers[customer], cars[car].id, locations[car % 4], plans[1], offset, length, status, cars[car].daily_rate],
      );
      const booking_id = rows[0].id;
      await insert('booking_status_history', { booking_id, old_status: null, new_status: status, created_by: customers[customer] });
      if (car % 3 === 0) await insert('booking_extras', { booking_id, extra_id: extras[1], quantity: 1, price_per_day: 5 });
      if (status === 'completed') {
        await db.query(`INSERT INTO payments (booking_id, amount, method, created_by, created_at)
          SELECT id, total, 'card_terminal', $2, now() + make_interval(days => $3::int) FROM booking_details WHERE id = $1`, [booking_id, admin, offset]);
      }
      if (rating) await insert('reviews', { booking_id, rating, comment, is_approved: true, created_by: customers[customer] });
    }
    await db.query("INSERT INTO maintenance_records (car_id, type, description, cost, scheduled_date, status) VALUES ($1, 'Oil change', 'Oil and filters', 120, current_date - 40, 'completed'), ($2, 'Tyres', 'Winter tyres', 380, current_date + 6, 'scheduled')", [cars[0].id, cars[2].id]);
    console.log('Demo data created');
  });
}
