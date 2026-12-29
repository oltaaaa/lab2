import { invalidate } from '../../lib/cache.js';
import { badRequest, forbidden, notFound } from '../../lib/errors.js';
import { FORMATS, fromFile, toFile } from '../../lib/tabular.js';
import * as audit from '../audit/audit.service.js';
import { DATASETS } from './data-transfer.datasets.js';
import { dataTransferRepo } from './data-transfer.repo.js';

const MAX_ROWS = 5000;

function dataset(name, actor) {
  if (!Object.hasOwn(DATASETS, name)) throw notFound('List');
  if (!actor.permissions.includes(DATASETS[name].permission)) throw forbidden();
  return DATASETS[name];
}

export const list = (actor) =>
  Object.entries(DATASETS)
    .filter(([, d]) => actor.permissions.includes(d.permission))
    .map(([key, d]) => ({ key, label: d.label, columns: d.columns, can_import: Boolean(d.schema) }));

export async function exportData(name, format, actor) {
  const d = dataset(name, actor);
  if (!Object.hasOwn(FORMATS, format)) throw badRequest('Choose csv, xlsx or json');
  const file = await toFile(await dataTransferRepo.readAll(d), d.columns, format, d.label);
  await audit.record({ actor, action: 'export', entity: name, newValue: { format } });
  return file;
}

export async function importData(name, upload, actor) {
  const d = dataset(name, actor);
  if (!d.schema) throw badRequest('This list can only be exported');
  const raw = await fromFile(upload.buffer, upload.originalname);
  if (!raw.length) throw badRequest('The file has no records');
  if (raw.length > MAX_ROWS) throw badRequest(`Import at most ${MAX_ROWS} records at once`);

  const errors = [];
  const rows = raw.map((row, i) => {
    const result = d.schema.safeParse(row);
    if (!result.success) result.error.issues.forEach((e) => errors.push({ row: i + 1, field: e.path.join('.'), message: e.message }));
    return result.data;
  });
  if (errors.length) throw badRequest(`Nothing was imported: ${errors.length} value(s) need fixing`, errors.slice(0, 50));

  const summary = await dataTransferRepo.upsertAll(d, rows, actor.id);
  await audit.record({ actor, action: 'import', entity: name, newValue: summary });
  await invalidate(...d.clears);
  return summary;
}
