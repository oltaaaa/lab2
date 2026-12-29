import { z } from 'zod';

const wholeNumber = (min, max) => z.string().regex(/^\d+$/, 'Enter a whole number').refine((v) => +v >= min && +v <= max, `Enter a number from ${min} to ${max}`);

/** Every known setting and its rule. Unknown keys are refused. */
export const settingRules = {
  company_name: z.string().trim().min(1).max(80),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, 'Use a 3-letter code such as EUR'),
  support_email: z.email(),
  max_booking_days: wholeNumber(1, 365),
  auto_confirm_bookings: z.enum(['true', 'false']),
};
export const updateSettingSchema = z.object({ value: z.coerce.string().max(500) });
