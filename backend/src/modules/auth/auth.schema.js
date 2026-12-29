import { z } from 'zod';

// bcrypt only reads the first 72 bytes, so longer passwords are refused instead of silently cut
export const passwordSchema = z.string().min(8, 'Use at least 8 characters')
  .refine((v) => Buffer.byteLength(v) <= 72, 'Use at most 72 characters')
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Use at least one letter and one number');
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(255));

export const registerSchema = z.object({
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().min(1).max(80),
  email: emailSchema,
  phone: z.string().trim().max(40).nullish(),
  password: passwordSchema,
});
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(200) });
