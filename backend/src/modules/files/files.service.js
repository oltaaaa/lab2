import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';
import { invalidate } from '../../lib/cache.js';
import { badRequest, notFound } from '../../lib/errors.js';
import * as audit from '../audit/audit.service.js';
import { carsRepo } from '../cars/cars.repo.js';
import { filesRepo } from './files.repo.js';

/** Detects the real image type from the first bytes; the name sent by the browser is not trusted. */
function imageExtension(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  throw badRequest('Upload a JPG, PNG or WebP image');
}

async function save(entity, entityId, file, actor) {
  const name = `${randomUUID()}.${imageExtension(file.buffer)}`;
  await mkdir(env.UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(env.UPLOAD_DIR, name), file.buffer);
  return filesRepo.insert({ entity, entityId, filename: file.originalname.slice(0, 255), path: `/uploads/${name}`, size: file.size }, actor.id);
}

async function removeRow(row) {
  await filesRepo.remove(row.id);
  await unlink(path.join(env.UPLOAD_DIR, path.basename(row.file_path))).catch(() => {});
}

export async function addCarPhoto(carId, file, actor) {
  if (!(await carsRepo.findById(carId))) throw notFound('Car');
  const saved = await save('car', carId, file, actor);
  await audit.record({ actor, action: 'upload', entity: 'file', entityId: saved.id, newValue: saved });
  await invalidate('cars');
  return saved;
}

export async function removeCarPhoto(id, actor) {
  const row = await filesRepo.findById(id);
  if (!row || row.entity !== 'car') throw notFound('Photo');
  await removeRow(row);
  await audit.record({ actor, action: 'delete', entity: 'file', entityId: id, oldValue: row });
  await invalidate('cars');
}

/** Saves the new file and removes the previous ones (used for avatars). */
export async function replaceAll(entity, entityId, file, actor) {
  const old = await filesRepo.findFor(entity, entityId);
  await save(entity, entityId, file, actor);
  await Promise.all(old.map(removeRow));
}
