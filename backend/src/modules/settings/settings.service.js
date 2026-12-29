import { cached, invalidate } from '../../lib/cache.js';
import { notFound } from '../../lib/errors.js';
import { broadcast } from '../../realtime/socket.js';
import * as audit from '../audit/audit.service.js';
import { settingsRepo } from './settings.repo.js';
import { settingRules } from './settings.schema.js';

const PUBLIC_KEYS = ['company_name', 'currency', 'support_email', 'max_booking_days'];

export const list = () => cached('settings', 'all', 600, () => settingsRepo.list());

export const asObject = async () => Object.fromEntries((await list()).map((s) => [s.key, s.value]));

export async function listPublic() {
  const all = await asObject();
  return Object.fromEntries(PUBLIC_KEYS.map((k) => [k, all[k]]));
}

export async function update(key, rawValue, actor) {
  if (!Object.hasOwn(settingRules, key)) throw notFound('Setting');
  const value = settingRules[key].parse(rawValue);
  const before = (await settingsRepo.list()).find((s) => s.key === key);
  const row = await settingsRepo.update(key, value, actor.id);
  await audit.record({ actor, action: 'update', entity: 'setting', entityId: key, oldValue: before, newValue: row });
  await invalidate('settings');
  broadcast('settings:updated', { key });
  return row;
}
