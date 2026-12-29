import { actorOf } from '../../lib/actor.js';
import * as bookingsService from './bookings.service.js';

export const listAll = async (req, res) => res.json(await bookingsService.listAll(req.query));
export const listMine = async (req, res) => res.json(await bookingsService.listMine(req.query, actorOf(req)));
export const get = async (req, res) => res.json({ data: await bookingsService.get(req.params.id, actorOf(req)) });
export const create = async (req, res) => res.status(201).json({ data: await bookingsService.create(req.body, actorOf(req)) });
export const changeStatus = async (req, res) => res.json({ data: await bookingsService.changeStatus(req.params.id, req.body, actorOf(req)) });
export const cancelMine = async (req, res) => res.json({ data: await bookingsService.cancelMine(req.params.id, req.body, actorOf(req)) });
