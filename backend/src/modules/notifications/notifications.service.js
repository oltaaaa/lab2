import { notFound } from '../../lib/errors.js';
import { emitToUser } from '../../realtime/socket.js';
import { usersRepo } from '../users/users.repo.js';
import { notificationsRepo } from './notifications.repo.js';

/** Saves the notification and pushes it live over WebSocket. A failure never breaks the main action. */
export async function notify(userIds, notification) {
  const ids = [].concat(userIds);
  if (!ids.length) return;
  try {
    for (const { user_id, ...row } of await notificationsRepo.insertMany(ids, notification)) emitToUser(user_id, 'notification:new', row);
  } catch (err) {
    console.error('Notification failed:', err.message);
  }
}
export const notifyPermission = async (permission, notification) => notify(await usersRepo.idsWithPermission(permission), notification);

export async function list(userId, query) {
  const [result, unread] = await Promise.all([notificationsRepo.list(userId, query), notificationsRepo.unreadCount(userId)]);
  return { ...result, meta: { ...result.meta, unread } };
}
export async function markRead(id, userId) {
  if (!(await notificationsRepo.markRead(id, userId))) throw notFound('Notification');
}
export const markAllRead = (userId) => notificationsRepo.markAllRead(userId);
