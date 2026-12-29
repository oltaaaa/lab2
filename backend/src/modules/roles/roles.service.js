import { conflict, notFound } from '../../lib/errors.js';
import { disconnectUser } from '../../realtime/socket.js';
import * as audit from '../audit/audit.service.js';
import { clearAuthContext } from '../auth/auth.service.js';
import { rolesRepo } from './roles.repo.js';

// The code depends on these names (new accounts receive "User")
const SYSTEM_ROLES = ['Admin', 'Manager', 'User'];

export const list = () => rolesRepo.list();
export const permissions = () => rolesRepo.permissions();

async function get(id) {
  const role = await rolesRepo.findById(id);
  if (!role) throw notFound('Role');
  return role;
}

async function refreshUsers(ids) {
  await Promise.all(ids.map(clearAuthContext));
  ids.forEach(disconnectUser);
}

export async function create(data, actor) {
  const role = await rolesRepo.create(data, actor.id);
  await audit.record({ actor, action: 'create', entity: 'role', entityId: role.id, newValue: role });
  return role;
}

export async function update(id, data, actor) {
  const before = await get(id);
  if (before.name === 'Admin' && data.permissions) throw conflict('The Admin role always has every permission');
  if (SYSTEM_ROLES.includes(before.name) && data.name && data.name !== before.name) throw conflict('System roles cannot be renamed');
  const role = await rolesRepo.update(id, data, actor.id);
  await audit.record({ actor, action: 'update', entity: 'role', entityId: id, oldValue: before, newValue: role });
  await refreshUsers(await rolesRepo.userIds(id));
  return role;
}

export async function remove(id, actor) {
  const role = await get(id);
  if (SYSTEM_ROLES.includes(role.name)) throw conflict('System roles cannot be deleted');
  if (role.users_count > 0) throw conflict('Move the users of this role to another role first');
  await rolesRepo.remove(id);
  await audit.record({ actor, action: 'delete', entity: 'role', entityId: id, oldValue: role });
}
