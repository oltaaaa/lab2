import { actorOf } from '../../lib/actor.js';
import * as carsService from './cars.service.js';

export const list = async (req, res) => res.json(await carsService.list(req.query, actorOf(req)));
export const get = async (req, res) => res.json({ data: await carsService.get(req.params.id, actorOf(req)) });
export const availability = async (req, res) => res.json({ data: await carsService.availability(req.params.id) });
export const create = async (req, res) => res.status(201).json({ data: await carsService.create(req.body, actorOf(req)) });
export const update = async (req, res) => res.json({ data: await carsService.update(req.params.id, req.body, actorOf(req)) });
export const retire = async (req, res) => {
  await carsService.retire(req.params.id, actorOf(req));
  res.status(204).end();
};
