import { notFound } from '../../lib/errors.js';
import { emitToPermission, emitToUser } from '../../realtime/socket.js';
import { usersRepo } from '../users/users.repo.js';
import { messagesRepo } from './messages.repo.js';

function deliver(message) {
  emitToUser(message.customer_id, 'chat:message', message);
  emitToPermission('chat.support', 'chat:message', message);
  return message;
}

// Customer side: always their own thread
export async function myThread(userId) {
  await messagesRepo.markRead(userId, false);
  return messagesRepo.thread(userId);
}
export const sendAsCustomer = async (userId, body) => deliver(await messagesRepo.insert(userId, userId, body));

// Staff side
export const threads = () => messagesRepo.threads();
export async function openThread(customerId) {
  await messagesRepo.markRead(customerId, true);
  return messagesRepo.thread(customerId);
}
export async function reply(customerId, staffId, body) {
  if (!(await usersRepo.findById(customerId))) throw notFound('Customer');
  return deliver(await messagesRepo.insert(customerId, staffId, body));
}
