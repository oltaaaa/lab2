import { actorOf } from '../../lib/actor.js';
import * as usersService from './users.service.js';

export const list = async (req, res) => res.json(await usersService.list({ ...req.query, limit: Math.min(Number(req.query.limit) || 20, 100) }));
export const get = async (req, res) => res.json({ data: await usersService.get(req.params.id) });
export const create = async (req, res) => res.status(201).json({ data: await usersService.create(req.body, actorOf(req)) });
export const update = async (req, res) => res.json({ data: await usersService.update(req.params.id, req.body, actorOf(req)) });
export const deactivate = async (req, res) => {
  await usersService.deactivate(req.params.id, actorOf(req));
  res.status(204).end();
};

export const me = async (req, res) => res.json({ data: req.user });
export const updateMe = async (req, res) => res.json({ data: await usersService.updateMe(req.body, actorOf(req)) });
export const changePassword = async (req, res) => {
  await usersService.changePassword(req.body, actorOf(req));
  res.status(204).end();
};
export const setAvatar = async (req, res) => res.json({ data: await usersService.setAvatar(req.file, actorOf(req)) });
