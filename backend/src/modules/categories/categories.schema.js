import { z } from 'zod';

export const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).nullish(),
});
export const updateSchema = createSchema.partial();
