import { actorOf } from '../../lib/actor.js';
import * as reviewsService from './reviews.service.js';

export const list = async (req, res) => res.json(await reviewsService.list(req.query));
export const listLatest = async (req, res) => res.json({ data: await reviewsService.listLatest() });
export const listForCar = async (req, res) => res.json({ data: await reviewsService.listForCar(req.params.carId) });
export const create = async (req, res) => res.status(201).json({ data: await reviewsService.create(req.body, actorOf(req)) });
export const moderate = async (req, res) => res.json({ data: await reviewsService.moderate(req.params.id, req.body, actorOf(req)) });
export const remove = async (req, res) => {
  await reviewsService.remove(req.params.id, actorOf(req));
  res.status(204).end();
};
