import { z } from 'zod';

const id = z.coerce.number().int().positive();
export const createBookingSchema = z.object({
  car_id: id,
  pickup_location_id: id,
  dropoff_location_id: id,
  insurance_plan_id: id.nullish(),
  start_date: z.iso.date(),
  end_date: z.iso.date(),
  extras: z.array(z.object({ id, quantity: z.coerce.number().int().min(1).max(10) })).max(20).default([]),
  promo_code: z.string().trim().max(40).nullish(),
  notes: z.string().trim().max(1000).nullish(),
});
export const changeStatusSchema = z.object({
  status: z.enum(['confirmed', 'active', 'completed', 'cancelled']),
  note: z.string().trim().max(500).nullish(),
});
export const cancelSchema = z.object({ note: z.string().trim().max(500).nullish() });
