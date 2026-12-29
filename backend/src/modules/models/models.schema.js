import { z } from 'zod';

export const createSchema = z.object({
  brand_id: z.coerce.number().int().positive(),
  category_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(1).max(80),
  seats: z.coerce.number().int().min(1).max(60),
  doors: z.coerce.number().int().min(1).max(8),
});
export const updateSchema = createSchema.partial();
