import { actorOf } from '../../lib/actor.js';
import * as settingsService from './settings.service.js';

export const list = async (req, res) => res.json({ data: await settingsService.list() });
export const listPublic = async (req, res) => res.json({ data: await settingsService.listPublic() });
export const update = async (req, res) => res.json({ data: await settingsService.update(req.params.key, req.body.value, actorOf(req)) });
