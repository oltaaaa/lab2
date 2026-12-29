import { z } from 'zod';

const fields = z.object({
  car_id: z.coerce.number().int().positive(),
  type: z.string().trim().min(1).max(80),
  description: z.string().trim().max(1000).nullish(),
  cost: z.coerce.number().min(0).max(99999999),
  scheduled_date: z.iso.date(),
  status: z.enum(['scheduled', 'in_progress', 'completed']),
});
export const createSchema = fields.partial({ cost: true, status: true });
export const updateSchema = fields.omit({ car_id: true }).partial();
