import { cached, invalidate } from '../../lib/cache.js';
import { notFound } from '../../lib/errors.js';
import { broadcast } from '../../realtime/socket.js';
import * as audit from '../audit/audit.service.js';
import { cmsRepo } from './cms.repo.js';
import { cmsSchemas } from './cms.schema.js';

/** All website content as { hero: {...}, theme: {...}, ... } */
export const getAll = () => cached('cms', 'all', 3600, async () => Object.fromEntries((await cmsRepo.all()).map((r) => [r.key, r.value])));

export async function update(key, body, actor) {
  if (!Object.hasOwn(cmsSchemas, key)) throw notFound('Content block');
  const value = cmsSchemas[key].parse(body);
  const before = (await getAll())[key];
  await cmsRepo.upsert(key, value, actor.id);
  await audit.record({ actor, action: 'update', entity: 'cms', entityId: key, oldValue: before, newValue: value });
  await invalidate('cms');
  broadcast('cms:updated', { key }); // open pages change without a refresh
  return value;
}
