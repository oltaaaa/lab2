import { z } from 'zod';

export const createReviewSchema = z.object({
  booking_id: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).nullish(),
});
export const moderateSchema = z.object({ is_approved: z.boolean() });
