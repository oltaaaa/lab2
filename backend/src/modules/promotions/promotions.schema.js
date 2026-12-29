import { z } from 'zod';

const fields = z.object({
  code: z.string().trim().toUpperCase().min(3).max(40).regex(/^[A-Z0-9_-]+$/, 'Use only letters, numbers, - and _'),
  description: z.string().trim().max(500).nullish(),
  discount_percent: z.coerce.number().gt(0).max(90),
  valid_from: z.iso.date(),
  valid_to: z.iso.date(),
  is_active: z.boolean().optional(),
});
export const createSchema = fields;
export const updateSchema = fields.partial();
