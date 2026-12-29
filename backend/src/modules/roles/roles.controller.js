import { actorOf } from '../../lib/actor.js';
import * as rolesService from './roles.service.js';

export const list = async (req, res) => res.json({ data: await rolesService.list() });
export const permissions = async (req, res) => res.json({ data: await rolesService.permissions() });
export const create = async (req, res) => res.status(201).json({ data: await rolesService.create(req.body, actorOf(req)) });
export const update = async (req, res) => res.json({ data: await rolesService.update(req.params.id, req.body, actorOf(req)) });
export const remove = async (req, res) => {
  await rolesService.remove(req.params.id, actorOf(req));
  res.status(204).end();
};
