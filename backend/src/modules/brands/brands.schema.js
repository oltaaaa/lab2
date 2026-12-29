import { z } from 'zod';

export const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
  country: z.string().trim().max(80).nullish(),
});
export const updateSchema = createSchema.partial();
