import { z } from 'zod';
import { emailSchema, passwordSchema } from '../auth/auth.schema.js';

const profile = {
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(40).nullish(),
};
const roles = z.array(z.string()).min(1, 'Choose at least one role');

export const createUserSchema = z.object({ ...profile, email: emailSchema, password: passwordSchema, roles });
export const updateUserSchema = z.object({ ...profile, email: emailSchema, is_active: z.boolean(), roles }).partial();
export const updateMeSchema = z.object(profile).partial();
export const changePasswordSchema = z.object({ current_password: z.string().min(1).max(200), new_password: passwordSchema });
