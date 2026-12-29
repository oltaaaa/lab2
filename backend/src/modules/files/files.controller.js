import { actorOf } from '../../lib/actor.js';
import * as filesService from './files.service.js';

export const addCarPhoto = async (req, res) => res.status(201).json({ data: await filesService.addCarPhoto(req.params.carId, req.file, actorOf(req)) });
export const removeCarPhoto = async (req, res) => {
  await filesService.removeCarPhoto(req.params.id, actorOf(req));
  res.status(204).end();
};
