import { actorOf } from '../../lib/actor.js';
import * as paymentsService from './payments.service.js';

export const list = async (req, res) => res.json(await paymentsService.list(req.query));
export const create = async (req, res) => res.status(201).json({ data: await paymentsService.create(req.body, actorOf(req)) });
export const refund = async (req, res) => res.json({ data: await paymentsService.refund(req.params.id, actorOf(req)) });
