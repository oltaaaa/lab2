import { badRequest } from '../../lib/errors.js';
import { FORMATS, toFile } from '../../lib/tabular.js';
import * as audit from '../audit/audit.service.js';
import { SOURCES } from './reports.definitions.js';
import { reportsRepo } from './reports.repo.js';

const labels = (o) => Object.entries(o).map(([key, [label]]) => ({ key, label }));

/** Lets the frontend build the report form without knowing the SQL. */
export const options = () =>
  Object.entries(SOURCES).map(([key, s]) => ({ key, label: s.label, dimensions: labels(s.dimensions), metrics: labels(s.metrics), statuses: s.status.values }));

export async function run(r) {
  const source = SOURCES[r.source];
  const data = await reportsRepo.run(source, r);
  const columns = [{ key: 'dimension', label: source.dimensions[r.dimension][0] }, ...r.metrics.map((m) => ({ key: m, label: source.metrics[m][0] }))];
  const rows = data.map((d) => ({ dimension: d.dimension, ...Object.fromEntries(r.metrics.map((m, i) => [m, d[`m${i}`]])) }));
  return { title: `${source.label} by ${columns[0].label.toLowerCase()}`, from: r.from, to: r.to, columns, rows };
}

export async function exportReport(r, format, actor) {
  if (!Object.hasOwn(FORMATS, format)) throw badRequest('Choose csv, xlsx or json');
  const report = await run(r);
  const rows = report.rows.map((row) => Object.fromEntries(report.columns.map((c) => [c.label, row[c.key]])));
  await audit.record({ actor, action: 'export', entity: 'report', newValue: { ...r, format } });
  return { file: await toFile(rows, report.columns.map((c) => c.label), format, report.title), name: `report-${r.source}-${r.from}-${r.to}` };
}
