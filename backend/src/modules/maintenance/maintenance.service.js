import { withTransaction } from '../../db/pool.js';
import { invalidate } from '../../lib/cache.js';
import { notFound } from '../../lib/errors.js';
import * as audit from '../audit/audit.service.js';
import { carsRepo } from '../cars/cars.repo.js';
import { maintenanceRepo } from './maintenance.repo.js';

export const list = (query) => maintenanceRepo.list(query);

/** A car is out of service exactly while one of its records is in progress. */
async function syncCar(carId, actor, db) {
  await carsRepo.setMaintenance(carId, (await maintenanceRepo.openCount(carId, db)) > 0, actor.id, db);
}

async function change(actor, action, work) {
  const row = await withTransaction(async (db) => {
    const { before, after } = await work(db);
    const record = after ?? before;
    await syncCar(record.car_id, actor, db);
    await audit.record({ actor, action, entity: 'maintenance', entityId: record.id, oldValue: before, newValue: after }, db);
    return record;
  });
  await invalidate('cars', 'dashboard');
  return row;
}

async function getOne(id, db) {
  const row = await maintenanceRepo.findById(id, db);
  if (!row) throw notFound('Maintenance record');
  return row;
}

export const create = (data, actor) => change(actor, 'create', async (db) => ({ after: await maintenanceRepo.create(data, actor.id, db) }));

export const update = (id, data, actor) =>
  change(actor, 'update', async (db) => ({ before: await getOne(id, db), after: await maintenanceRepo.update(id, data, actor.id, db) }));

export const remove = (id, actor) =>
  change(actor, 'delete', async (db) => {
    const before = await getOne(id, db);
    await maintenanceRepo.remove(id, db);
    return { before };
  });
