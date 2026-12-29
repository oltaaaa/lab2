import { z } from 'zod';
import { cached, invalidate, keyOf } from '../../lib/cache.js';
import { badRequest, notFound } from '../../lib/errors.js';
import * as audit from '../audit/audit.service.js';
import { carsRepo } from './cars.repo.js';

const isStaff = (actor) => actor.permissions.includes('cars.manage');
const isDate = (v) => z.iso.date().safeParse(v).success;

export async function list(query, actor) {
  const { from, to } = query;
  if (from || to) {
    if (!isDate(from) || !isDate(to)) throw badRequest('Choose both a pick-up and a return date');
    if (to < from) throw badRequest('The return date must be after the pick-up date');
  }
  const includeRetired = isStaff(actor) && query.all === 'true';
  // Bookings change availability, so date searches live only a few seconds in the cache
  return cached('cars', `list:${includeRetired}:${keyOf(query)}`, from ? 10 : 120, () => carsRepo.list(query, { includeRetired, from, to }));
}

export async function get(id, actor) {
  const car = await cached('cars', `one:${id}`, 120, () => carsRepo.findById(id));
  if (!car || (car.status === 'retired' && !isStaff(actor))) throw notFound('Car');
  if (isStaff(actor)) return car;
  const { vin, ...publicCar } = car; // the VIN is internal
  return publicCar;
}

export const availability = (id) => carsRepo.busyRanges(id);

export async function create(data, actor) {
  const car = await carsRepo.create(data, actor.id);
  await audit.record({ actor, action: 'create', entity: 'car', entityId: car.id, newValue: car });
  await invalidate('cars', 'dashboard');
  return car;
}

export async function update(id, data, actor) {
  const before = await carsRepo.findById(id);
  if (!before) throw notFound('Car');
  const car = await carsRepo.update(id, data, actor.id);
  await audit.record({ actor, action: 'update', entity: 'car', entityId: id, oldValue: before, newValue: car });
  await invalidate('cars', 'dashboard');
  return car;
}

/** Cars keep their booking history, so "delete" retires them. */
export const retire = (id, actor) => update(id, { status: 'retired', is_featured: false }, actor);
