import { withTransaction } from '../../db/pool.js';
import { invalidate } from '../../lib/cache.js';
import { today } from '../../lib/dates.js';
import { badRequest, conflict, notFound } from '../../lib/errors.js';
import { emitToPermission, emitToUser } from '../../realtime/socket.js';
import * as audit from '../audit/audit.service.js';
import { notify, notifyPermission } from '../notifications/notifications.service.js';
import { promotionsService } from '../promotions/promotions.service.js';
import * as settingsService from '../settings/settings.service.js';
import { bookingsRepo } from './bookings.repo.js';

/** Allowed status changes. Anything else is refused. */
const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['active', 'cancelled'],
  active: ['completed'],
  completed: [],
  cancelled: [],
};

const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

export const listAll = (query) => bookingsRepo.list(query);
export const listMine = (query, actor) => bookingsRepo.list(query, actor.id);

export async function get(id, actor) {
  const booking = await bookingsRepo.findById(id);
  const allowed = booking && (booking.user_id === actor.id || actor.permissions.includes('bookings.manage'));
  if (!allowed) throw notFound('Booking'); // same answer for "missing" and "not yours"
  return booking;
}

export async function create(data, actor) {
  const settings = await settingsService.asObject();
  if (data.start_date < today()) throw badRequest('The pick-up date cannot be in the past');
  if (data.end_date < data.start_date) throw badRequest('The return date must be after the pick-up date');
  if (daysBetween(data.start_date, data.end_date) > Number(settings.max_booking_days)) {
    throw badRequest(`A booking can last at most ${settings.max_booking_days} days`);
  }
  if (new Set(data.extras.map((e) => e.id)).size !== data.extras.length) throw badRequest('Each extra can be listed once');

  const status = settings.auto_confirm_bookings === 'true' ? 'confirmed' : 'pending';
  const booking = await withTransaction(async (db) => {
    const car = await bookingsRepo.lockCar(data.car_id, db);
    if (!car || car.status === 'retired') throw notFound('Car');
    if (car.status !== 'available') throw conflict('This car is in maintenance');

    let insuranceRate = 0;
    if (data.insurance_plan_id) {
      const plan = await bookingsRepo.findInsurance(data.insurance_plan_id, db);
      if (!plan) throw badRequest('Unknown insurance plan');
      insuranceRate = plan.price_per_day;
    }
    const promo = data.promo_code ? await promotionsService.check(data.promo_code, db) : null;
    const prices = new Map((await bookingsRepo.findExtras(data.extras.map((e) => e.id), db)).map((e) => [e.id, e.price_per_day]));
    if (prices.size !== data.extras.length) throw badRequest('Unknown extra');

    // Prices always come from the database, never from the browser.
    // Overlapping dates are refused by the bookings_no_overlap constraint.
    const id = await bookingsRepo.insert(
      { ...data, user_id: actor.id, status, daily_rate: car.daily_rate, insurance_rate: insuranceRate, promotion_id: promo?.id, discount_percent: promo?.discount_percent ?? 0 },
      actor.id, db,
    );
    for (const e of data.extras) await bookingsRepo.insertExtra(id, { ...e, price_per_day: prices.get(e.id) }, actor.id, db);
    await bookingsRepo.addHistory(id, null, status, null, actor.id, db);
    const saved = await bookingsRepo.findById(id, db);
    await audit.record({ actor, action: 'create', entity: 'booking', entityId: id, newValue: saved }, db);
    return saved;
  });

  await afterChange(booking);
  await notifyPermission('bookings.manage', {
    type: 'booking', title: 'New booking', message: `${booking.customer} booked ${booking.car} from ${booking.start_date} to ${booking.end_date}.`,
  });
  return booking;
}

async function moveTo(id, status, note, actor, check) {
  const { booking, old } = await withTransaction(async (db) => {
    const current = await bookingsRepo.lock(id, db);
    if (!current) throw notFound('Booking');
    check?.(current);
    if (!TRANSITIONS[current.status].includes(status)) throw conflict(`A ${current.status} booking cannot become ${status}`);
    await bookingsRepo.setStatus(id, status, actor.id, db);
    await bookingsRepo.addHistory(id, current.status, status, note, actor.id, db);
    await audit.record({ actor, action: 'change_status', entity: 'booking', entityId: id, oldValue: { status: current.status }, newValue: { status, note } }, db);
    return { booking: await bookingsRepo.findById(id, db), old: current.status };
  });
  await afterChange(booking);
  return { booking, old };
}

/** Staff changes the status; the customer is told immediately. */
export async function changeStatus(id, { status, note }, actor) {
  const { booking } = await moveTo(id, status, note, actor);
  await notify(booking.user_id, {
    type: 'booking', title: `Booking #${id} is ${status}`, message: `${booking.car}, ${booking.start_date} to ${booking.end_date}.${note ? ` Note: ${note}` : ''}`,
  });
  return booking;
}

export async function cancelMine(id, { note }, actor) {
  const { booking } = await moveTo(id, 'cancelled', note, actor, (b) => {
    if (b.user_id !== actor.id) throw notFound('Booking');
  });
  await notifyPermission('bookings.manage', { type: 'booking', title: `Booking #${id} was cancelled`, message: `${booking.customer} cancelled ${booking.car} (${booking.start_date}).` });
  return booking;
}

export async function afterChange(booking) {
  await invalidate('cars', 'dashboard');
  const event = { id: booking.id, status: booking.status };
  emitToUser(booking.user_id, 'booking:changed', event);
  emitToPermission('bookings.manage', 'booking:changed', event);
}
