import { z } from 'zod';

export const createPaymentSchema = z.object({
  booking_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive().max(99999999).refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Use at most 2 decimals'),
  method: z.enum(['cash', 'card_terminal', 'bank_transfer']),
  reference: z.string().trim().max(120).nullish(),
});
