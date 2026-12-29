import { badRequest, conflict, notFound } from '../../lib/errors.js';
import { disconnectUser } from '../../realtime/socket.js';
import * as audit from '../audit/audit.service.js';
import * as authService from '../auth/auth.service.js';
import * as filesService from '../files/files.service.js';
import { usersRepo } from './users.repo.js';

export const list = (query) => usersRepo.list(query);

export async function get(id) {
  const user = await usersRepo.findById(id);
  if (!user) throw notFound('User');
  return user;
}

async function checkRoles(names) {
  const found = await usersRepo.existingRoles(names);
  const missing = names.filter((n) => !found.includes(n));
  if (missing.length) throw badRequest(`Unknown role: ${missing.join(', ')}`);
}

export async function create(data, actor) {
  await checkRoles(data.roles);
  const { password, ...rest } = data;
  const user = await usersRepo.create({ ...rest, password_hash: await authService.hashPassword(password) }, data.roles, actor.id);
  await audit.record({ actor, action: 'create', entity: 'user', entityId: user.id, newValue: user });
  return user;
}

export async function update(id, data, actor) {
  const before = await get(id);
  if (data.roles) await checkRoles(data.roles);
  const accessChanged = data.roles !== undefined || data.is_active !== undefined;
  const user = await usersRepo.update(id, data, actor.id, accessChanged && (async (db) => {
    if ((await usersRepo.countActiveWithPermission('users.manage', db)) === 0) {
      throw conflict('At least one active administrator must remain');
    }
  }));
  await audit.record({ actor, action: 'update', entity: 'user', entityId: id, oldValue: before, newValue: user });
  await authService.clearAuthContext(id);
  if (!user.is_active) await authService.endAllSessions(id);
  if (accessChanged) disconnectUser(id);
  return user;
}

/** Users are deactivated, never deleted: bookings and audit logs must keep their owner. */
export const deactivate = (id, actor) => update(id, { is_active: false }, actor);

export async function updateMe(data, actor) {
  await usersRepo.update(actor.id, data, actor.id);
  await authService.clearAuthContext(actor.id);
  return authService.getAuthContext(actor.id);
}

export async function changePassword({ current_password, new_password }, actor) {
  const hash = await usersRepo.findPasswordHash(actor.id);
  if (!(await authService.checkPassword(current_password, hash))) throw badRequest('The current password is wrong');
  await usersRepo.update(actor.id, { password_hash: await authService.hashPassword(new_password) }, actor.id);
  await authService.endAllSessions(actor.id);
  await audit.record({ actor, action: 'change_password', entity: 'user', entityId: actor.id });
}

export async function setAvatar(file, actor) {
  await filesService.replaceAll('user', actor.id, file, actor);
  await authService.clearAuthContext(actor.id);
  return authService.getAuthContext(actor.id);
}
