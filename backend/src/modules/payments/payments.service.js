import { withTransaction } from '../../db/pool.js';
import { conflict, notFound } from '../../lib/errors.js';
import * as audit from '../audit/audit.service.js';
import { bookingsRepo } from '../bookings/bookings.repo.js';
import { afterChange } from '../bookings/bookings.service.js';
import { notify } from '../notifications/notifications.service.js';
import { paymentsRepo } from './payments.repo.js';

export const list = (query) => paymentsRepo.list(query);

/** Staff records money received at the office. The booking row is locked, so two payments cannot exceed the total. */
export async function create(data, actor) {
  const { payment, booking } = await withTransaction(async (db) => {
    const booking = await bookingsRepo.lock(data.booking_id, db);
    if (!booking) throw notFound('Booking');
    if (booking.status === 'cancelled') throw conflict('A cancelled booking cannot be paid');
    const due = await paymentsRepo.balance(booking.id, db);
    if (data.amount > due) throw conflict(`Only ${due.toFixed(2)} is left to pay`);
    const payment = await paymentsRepo.findById(await paymentsRepo.insert(data, actor.id, db), db);
    await audit.record({ actor, action: 'create', entity: 'payment', entityId: payment.id, newValue: payment }, db);
    return { payment, booking };
  });
  await afterChange(booking);
  await notify(booking.user_id, { type: 'payment', title: 'Payment received', message: `We received ${payment.amount.toFixed(2)} for booking #${booking.id}.` });
  return payment;
}

export async function refund(id, actor) {
  const { payment, booking } = await withTransaction(async (db) => {
    const before = await paymentsRepo.findById(id, db);
    if (!before) throw notFound('Payment');
    const booking = await bookingsRepo.lock(before.booking_id, db);
    if (!(await paymentsRepo.refund(id, actor.id, db))) throw conflict('This payment was already refunded');
    const payment = await paymentsRepo.findById(id, db);
    await audit.record({ actor, action: 'refund', entity: 'payment', entityId: id, oldValue: before, newValue: payment }, db);
    return { payment, booking };
  });
  await afterChange(booking);
  await notify(booking.user_id, { type: 'payment', title: 'Payment refunded', message: `${payment.amount.toFixed(2)} for booking #${booking.id} was refunded.` });
  return payment;
}
