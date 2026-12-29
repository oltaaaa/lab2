import { z } from 'zod';
import { SOURCES } from './reports.definitions.js';

export const reportSchema = z.object({
  source: z.enum(Object.keys(SOURCES)),
  dimension: z.string(),
  metrics: z.array(z.string()).min(1, 'Choose at least one value').max(6),
  from: z.iso.date(),
  to: z.iso.date(),
  status: z.string().nullish(),
  sort: z.string().nullish(),
  order: z.enum(['asc', 'desc']).default('asc'),
}).superRefine((r, ctx) => {
  const source = SOURCES[r.source];
  const issue = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message });
  if (!source) return;
  if (!Object.hasOwn(source.dimensions, r.dimension)) issue('dimension', 'Unknown grouping');
  if (new Set(r.metrics).size !== r.metrics.length || r.metrics.some((m) => !Object.hasOwn(source.metrics, m))) issue('metrics', 'Unknown value');
  if (r.status && !source.status.values.includes(r.status)) issue('status', 'Unknown status');
  if (r.sort && r.sort !== 'dimension' && !r.metrics.includes(r.sort)) issue('sort', 'Sort by a value that is in the report');
  if (r.to < r.from) issue('to', 'The end date must be after the start date');
});
