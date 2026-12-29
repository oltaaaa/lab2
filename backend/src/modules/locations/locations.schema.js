import { z } from 'zod';

export const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(80),
  address: z.string().trim().min(1).max(255),
  phone: z.string().trim().max(40).nullish(),
});
export const updateSchema = createSchema.partial();
