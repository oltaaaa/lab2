import { z } from 'zod';

export const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
});
export const updateSchema = createSchema.partial();
