import { z } from 'zod';

export const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(50),
  description: z.string().trim().max(500).nullish(),
  permissions: z.array(z.string()).default([]),
});
export const updateRoleSchema = z.object({
  name: z.string().trim().min(2).max(50).optional(),
  description: z.string().trim().max(500).nullish(),
  permissions: z.array(z.string()).optional(),
});
