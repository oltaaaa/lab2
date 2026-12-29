import * as notificationsService from './notifications.service.js';

export const list = async (req, res) => res.json(await notificationsService.list(req.user.id, req.query));
export const markRead = async (req, res) => {
  await notificationsService.markRead(req.params.id, req.user.id);
  res.status(204).end();
};
export const markAllRead = async (req, res) => {
  await notificationsService.markAllRead(req.user.id);
  res.status(204).end();
};
