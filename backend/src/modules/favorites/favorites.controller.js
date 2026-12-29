import * as favoritesService from './favorites.service.js';

export const list = async (req, res) => res.json({ data: await favoritesService.list(req.user.id) });
export const add = async (req, res) => {
  await favoritesService.add(req.user.id, req.params.carId);
  res.status(204).end();
};
export const remove = async (req, res) => {
  await favoritesService.remove(req.user.id, req.params.carId);
  res.status(204).end();
};
