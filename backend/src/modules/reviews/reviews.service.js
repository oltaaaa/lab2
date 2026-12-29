import { cached, invalidate } from '../../lib/cache.js';
import { conflict, notFound } from '../../lib/errors.js';
import * as audit from '../audit/audit.service.js';
import { bookingsRepo } from '../bookings/bookings.repo.js';
import { notifyPermission } from '../notifications/notifications.service.js';
import { reviewsRepo } from './reviews.repo.js';

export const list = (query) => reviewsRepo.list(query);
export const listForCar = (carId) => cached('reviews', `car:${carId}`, 300, () => reviewsRepo.listPublic(carId, 50));
export const listLatest = () => cached('reviews', 'latest', 300, () => reviewsRepo.listPublic(null, 6));

export async function create(data, actor) {
  const booking = await bookingsRepo.findById(data.booking_id);
  if (!booking || booking.user_id !== actor.id) throw notFound('Booking');
  if (booking.status !== 'completed') throw conflict('You can review a car after the rental is completed');
  if (booking.reviewed) throw conflict('You already reviewed this booking');
  const review = await reviewsRepo.findById(await reviewsRepo.insert(data, actor.id));
  await notifyPermission('reviews.moderate', { type: 'review', title: 'New review to approve', message: `${review.customer} gave ${review.car} ${review.rating}/5.` });
  return review;
}

async function get(id) {
  const review = await reviewsRepo.findById(id);
  if (!review) throw notFound('Review');
  return review;
}

export async function moderate(id, { is_approved }, actor) {
  const before = await get(id);
  await reviewsRepo.setApproved(id, is_approved, actor.id);
  await audit.record({ actor, action: is_approved ? 'approve' : 'hide', entity: 'review', entityId: id, oldValue: { is_approved: before.is_approved }, newValue: { is_approved } });
  await invalidate('reviews', 'cars');
  return get(id);
}

export async function remove(id, actor) {
  const before = await get(id);
  await reviewsRepo.remove(id);
  await audit.record({ actor, action: 'delete', entity: 'review', entityId: id, oldValue: before });
  await invalidate('reviews', 'cars');
}
