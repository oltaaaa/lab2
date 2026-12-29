/**
 * End-to-end API tests. They run against the running containers:
 *   docker compose up -d
 *   cd backend && node --env-file=../.env --test tests/
 * They create their own test users and clean up what they change.
 */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { io } from 'socket.io-client';

const BASE = process.env.TEST_URL ?? 'http://localhost:4000';
const PASSWORD = process.env.SEED_PASSWORD;
const run = Date.now().toString(36);
const day = (n) => new Date(Date.now() + n * 86400000).toLocaleDateString('en-CA');
let admin, manager, alice, bob, car;
const cleanup = [];

async function call(method, path, { token, body, form, headers } = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { 'Content-Type': 'application/json' }), ...headers },
    body: form ?? (body && JSON.stringify(body)),
  });
  const buffer = Buffer.from(await res.arrayBuffer());
  let json = null;
  try { json = JSON.parse(buffer); } catch { /* file or empty */ }
  return { status: res.status, json, buffer, cookie: res.headers.getSetCookie()[0]?.split(';')[0], headers: res.headers };
}
const login = async (email) => {
  const r = await call('POST', '/auth/login', { body: { email, password: PASSWORD } });
  assert.equal(r.status, 200, `login ${email}`);
  return { token: r.json.data.accessToken, cookie: r.cookie, ...r.json.data.user };
};
const register = async (name) => {
  const r = await call('POST', '/auth/register', { body: { first_name: name, last_name: 'Test', email: `${name}-${run}@test.example.com`, password: 'test-pass-1' } });
  assert.equal(r.status, 201);
  return { token: r.json.data.accessToken, cookie: r.cookie, ...r.json.data.user };
};
const event = (socket, name, ms = 4000) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error(`no ${name} event`)), ms);
  socket.once(name, (d) => { clearTimeout(t); resolve(d); });
});
const connect = async (token) => {
  const s = io(BASE, { auth: { token }, transports: ['websocket'], forceNew: true });
  cleanup.push(() => s.disconnect());
  await event(s, 'connect');
  return s;
};

before(async () => {
  [admin, manager, alice, bob] = await Promise.all([login('admin@driveeasy.test'), login('manager@driveeasy.test'), register('alice'), register('bob')]);
  const [models, locations] = await Promise.all([call('GET', '/models'), call('GET', '/locations')]);
  const r = await call('POST', '/cars', { token: admin.token, body: { model_id: models.json.data[0].id, location_id: locations.json.data[0].id, plate_number: `T-${run}`, year: 2024, color: 'Blue', mileage: 1, transmission: 'manual', fuel_type: 'petrol', daily_rate: 50 } });
  assert.equal(r.status, 201);
  car = r.json.data;
});
after(async () => {
  await call('DELETE', `/cars/${car.id}`, { token: admin.token });
  await Promise.all([alice, bob].map((u) => call('DELETE', `/users/${u.id}`, { token: admin.token })));
  cleanup.forEach((f) => f());
});
const booking = (from, to, extra) => ({ car_id: car.id, pickup_location_id: car.location_id, dropoff_location_id: car.location_id, start_date: day(from), end_date: day(to), ...extra });

test('roles protect endpoints', async () => {
  assert.equal((await call('GET', '/users')).status, 401);
  assert.equal((await call('GET', '/users', { token: alice.token })).status, 403);
  assert.equal((await call('GET', '/users', { token: manager.token })).status, 403);
  assert.equal((await call('GET', '/users', { token: admin.token })).status, 200);
  assert.equal((await call('POST', '/brands', { token: alice.token, body: { name: 'x' } })).status, 403);
  assert.equal((await call('GET', '/bookings', { token: alice.token })).status, 403);
});

test('passwords and secrets never leave the API', async () => {
  const r = await call('GET', '/users?limit=100', { token: admin.token });
  assert.ok(!r.buffer.toString().includes('password'));
  assert.ok(!('vin' in (await call('GET', `/cars/${car.id}`)).json.data));
});

test('refresh tokens rotate and stop working after logout', async () => {
  const user = await login('user@driveeasy.test');
  const first = await call('POST', '/auth/refresh', { headers: { Cookie: user.cookie } });
  assert.equal(first.status, 200);
  assert.notEqual(first.cookie, user.cookie);
  assert.equal((await call('POST', '/auth/logout', { headers: { Cookie: first.cookie } })).status, 204);
  assert.equal((await call('POST', '/auth/refresh', { headers: { Cookie: first.cookie } })).status, 401);
});

test('SQL injection attempts are treated as text', async () => {
  for (const q of ["' OR 1=1 --", "'; DROP TABLE users; --"]) {
    const r = await call('GET', `/cars?q=${encodeURIComponent(q)}`);
    assert.equal(r.status, 200);
    assert.equal(r.json.meta.total, 0);
  }
  assert.equal((await call('GET', '/cars?sort=id;drop&order=x')).status, 200);
  assert.equal((await call('GET', '/cars?minPrice=abc')).status, 400);
});

test('advanced search works on many lists', async () => {
  const lists = ['/cars?q=golf&minPrice=10&sort=daily_rate', '/bookings?q=dion&status=completed', '/users?q=mira&role=Manager', '/payments?method=card_terminal&sort=amount', '/reviews?minRating=4&isApproved=true', '/maintenance?status=completed', '/audit?action=login', '/models?q=toyota'];
  await Promise.all(lists.map(async (path) => {
    const r = await call('GET', path, { token: admin.token });
    assert.equal(r.status, 200, path);
    assert.ok(r.json.meta.total > 0, path);
  }));
});

test('booking: price, overlap, ownership, payment and status flow', async () => {
  const [extras, plans] = await Promise.all([call('GET', '/extras'), call('GET', '/insurance')]);
  const extra = extras.json.data[0];
  const plan = plans.json.data[0];
  const both = await Promise.all([alice, bob].map((u) => call('POST', '/bookings', { token: u.token, body: booking(10, 14, { insurance_plan_id: plan.id, extras: [{ id: extra.id, quantity: 2 }], promo_code: 'welcome10', total: 1 }) })));
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409], 'only one of two simultaneous bookings succeeds');
  const winner = both[0].status === 201 ? alice : bob;
  const other = winner === alice ? bob : alice;
  const b = both.find((r) => r.status === 201).json.data;
  const expected = Math.round(4 * (50 + plan.price_per_day + 2 * extra.price_per_day) * 0.9 * 100) / 100;
  assert.equal(b.total, expected);
  assert.equal(b.status, 'pending');

  assert.equal((await call('GET', `/bookings/${b.id}`, { token: other.token })).status, 404);
  assert.equal((await call('POST', `/bookings/${b.id}/cancel`, { token: other.token, body: {} })).status, 404);
  const free = await call('GET', `/cars?q=T-${run}&from=${day(12)}&to=${day(13)}`);
  assert.equal(free.json.meta.total, 0, 'booked car is hidden for those dates');

  const status = (s) => call('PATCH', `/bookings/${b.id}/status`, { token: manager.token, body: { status: s } });
  assert.equal((await status('completed')).status, 409, 'steps cannot be skipped');
  const socket = await connect(winner.token);
  const live = event(socket, 'notification:new');
  assert.equal((await status('confirmed')).status, 200);
  assert.match((await live).title, /confirmed/);

  const pay = (amount) => call('POST', '/payments', { token: manager.token, body: { booking_id: b.id, amount, method: 'cash' } });
  assert.equal((await pay(expected + 1)).status, 409);
  assert.deepEqual((await Promise.all([pay(expected), pay(expected)])).map((r) => r.status).sort(), [201, 409], 'cannot be paid twice');

  assert.equal((await call('POST', '/reviews', { token: winner.token, body: { booking_id: b.id, rating: 5 } })).status, 409);
  assert.equal((await status('active')).status, 200);
  assert.equal((await status('completed')).status, 200);
  assert.equal((await call('POST', '/reviews', { token: winner.token, body: { booking_id: b.id, rating: 5 } })).status, 201);
});

test('booking dates are checked', async () => {
  const post = (body) => call('POST', '/bookings', { token: alice.token, body });
  assert.equal((await post(booking(-3, 1))).status, 400);
  assert.equal((await post(booking(5, 3))).status, 400);
  assert.equal((await post(booking(5, 200))).status, 400);
  assert.equal((await post(booking(30, 31, { promo_code: 'WEEKEND20' }))).status, 400, 'expired code');
});

test('maintenance takes the car out of service and back', async () => {
  const m = await call('POST', '/maintenance', { token: manager.token, body: { car_id: car.id, type: 'Test', scheduled_date: day(0), status: 'in_progress' } });
  assert.equal(m.status, 201);
  assert.equal((await call('GET', `/cars/${car.id}`)).json.data.status, 'maintenance');
  assert.equal((await call('POST', '/bookings', { token: alice.token, body: booking(40, 41) })).status, 409);
  assert.equal((await call('DELETE', `/maintenance/${m.json.data.id}`, { token: manager.token })).status, 204);
  assert.equal((await call('GET', `/cars/${car.id}`)).json.data.status, 'available');
});

test('chat is delivered live and stays private', async () => {
  const [staff, own, stranger] = await Promise.all([connect(manager.token), connect(alice.token), connect(bob.token)]);
  let leaked = false;
  stranger.on('chat:message', () => { leaked = true; });
  const atStaff = event(staff, 'chat:message');
  assert.equal((await call('POST', '/messages/mine', { token: alice.token, body: { body: 'Hello' } })).status, 201);
  assert.equal((await atStaff).body, 'Hello');
  const atAlice = event(own, 'chat:message');
  assert.equal((await call('POST', `/messages/threads/${alice.id}`, { token: manager.token, body: { body: 'Hi Alice' } })).status, 201);
  assert.equal((await atAlice).body, 'Hi Alice');
  assert.equal(leaked, false);
  assert.equal((await call('GET', `/messages/threads/${alice.id}`, { token: bob.token })).status, 403);
});

test('CMS changes are validated, live and cached', async () => {
  const old = (await call('GET', '/cms')).json.data.footer;
  const guest = await connect();
  const live = event(guest, 'cms:updated');
  assert.equal((await call('PUT', '/cms/footer', { token: manager.token, body: { text: `Test ${run}` } })).status, 200);
  assert.equal((await live).key, 'footer');
  assert.equal((await call('GET', '/cms')).json.data.footer.text, `Test ${run}`);
  assert.equal((await call('PUT', '/cms/theme', { token: manager.token, body: { primary_color: 'red;}', rounded: true } })).status, 400);
  assert.equal((await call('PUT', '/cms/footer', { token: manager.token, body: old })).status, 200);
});

test('export and import in CSV, Excel and JSON', async () => {
  const names = ['brands', 'categories', 'locations', 'features', 'extras', 'insurance'];
  for (const format of ['csv', 'xlsx', 'json']) {
    await Promise.all(names.map(async (name) => {
      const file = await call('GET', `/data-transfer/${name}/export/${format}`, { token: admin.token });
      assert.equal(file.status, 200);
      const form = new FormData();
      form.append('file', new Blob([file.buffer]), `${name}.${format}`);
      const back = await call('POST', `/data-transfer/${name}/import`, { token: admin.token, form });
      assert.equal(back.status, 200, `${name}.${format} ${JSON.stringify(back.json)}`);
      assert.equal(back.json.data.created, 0, 'importing an export changes nothing');
      assert.ok(back.json.data.updated > 0);
    }));
  }
  const form = new FormData();
  form.append('file', new Blob([`name,price_per_day\nGood ${run},5\nBad ${run},-1\n`]), 'x.csv');
  const bad = await call('POST', '/data-transfer/extras/import', { token: admin.token, form });
  assert.equal(bad.status, 400);
  assert.equal(bad.json.error.details[0].row, 2);
  assert.equal((await call('GET', `/extras?q=${run}`)).json.meta.total, 0, 'nothing was saved');
});

test('reports run, filter and export', async () => {
  const options = (await call('GET', '/reports/options', { token: manager.token })).json.data;
  await Promise.all(options.flatMap((s) => s.dimensions.map(async (d) => {
    const body = { source: s.key, dimension: d.key, metrics: s.metrics.map((m) => m.key), from: day(-365), to: day(60), sort: s.metrics[0].key, order: 'desc' };
    const r = await call('POST', '/reports/run', { token: manager.token, body });
    assert.equal(r.status, 200, `${s.key}/${d.key}`);
    assert.ok(r.json.data.rows.length > 0);
  })));
  const body = { source: 'bookings', dimension: 'month', metrics: ['count'], from: day(-365), to: day(60) };
  assert.equal((await call('POST', '/reports/export/xlsx', { token: manager.token, body })).buffer.subarray(0, 2).toString(), 'PK');
  assert.equal((await call('POST', '/reports/run', { token: manager.token, body: { ...body, dimension: 'constructor' } })).status, 400);
});

test('uploads accept real images only', async () => {
  const send = (bytes) => { const form = new FormData(); form.append('file', new Blob([bytes]), 'photo.png'); return call('PUT', '/users/me/avatar', { token: alice.token, form }); };
  assert.equal((await send('<script>alert(1)</script>')).status, 400);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const ok = await send(png);
  assert.equal(ok.status, 200);
  assert.equal((await fetch(BASE + ok.json.data.avatar)).status, 200);
});

test('role changes apply at once and the last admin is protected', async () => {
  const patch = (id, body) => call('PATCH', `/users/${id}`, { token: admin.token, body });
  assert.equal((await patch(bob.id, { roles: ['Manager'] })).status, 200);
  assert.equal((await call('GET', '/bookings', { token: bob.token })).status, 200);
  assert.equal((await patch(bob.id, { roles: ['User'] })).status, 200);
  assert.equal((await call('GET', '/bookings', { token: bob.token })).status, 403);
  assert.equal((await patch(admin.id, { roles: ['User'] })).status, 409);
  assert.equal((await call('GET', '/users/me', { token: admin.token })).json.data.roles[0], 'Admin');
});

test('documentation and CORS', async () => {
  const docs = await call('GET', '/docs.json');
  assert.ok(Object.keys(docs.json.paths).length > 60);
  assert.equal((await call('GET', '/cms', { headers: { Origin: 'http://evil.example' } })).headers.get('access-control-allow-origin'), null);
  assert.equal((await call('GET', '/cms', { headers: { Origin: 'http://localhost:8080' } })).headers.get('access-control-allow-origin'), 'http://localhost:8080');
});
