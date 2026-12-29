import { actorOf } from '../../lib/actor.js';
import * as maintenanceService from './maintenance.service.js';

export const list = async (req, res) => res.json(await maintenanceService.list(req.query));
export const create = async (req, res) => res.status(201).json({ data: await maintenanceService.create(req.body, actorOf(req)) });
export const update = async (req, res) => res.json({ data: await maintenanceService.update(req.params.id, req.body, actorOf(req)) });
export const remove = async (req, res) => {
  await maintenanceService.remove(req.params.id, actorOf(req));
  res.status(204).end();
};
