import { actorOf } from '../../lib/actor.js';
import * as cmsService from './cms.service.js';

export const getAll = async (req, res) => res.json({ data: await cmsService.getAll() });
export const update = async (req, res) => res.json({ data: await cmsService.update(req.params.key, req.body, actorOf(req)) });
