import { z } from 'zod';

const fields = z.object({
  model_id: z.coerce.number().int().positive(),
  location_id: z.coerce.number().int().positive(),
  plate_number: z.string().trim().toUpperCase().min(2).max(20),
  vin: z.string().trim().toUpperCase().length(17, 'A VIN has exactly 17 characters').nullish().or(z.literal('').transform(() => null)),
  year: z.coerce.number().int().min(1980).max(2100),
  color: z.string().trim().min(1).max(40),
  mileage: z.coerce.number().int().min(0).max(2000000),
  transmission: z.enum(['manual', 'automatic']),
  fuel_type: z.enum(['petrol', 'diesel', 'hybrid', 'electric']),
  daily_rate: z.coerce.number().positive().max(100000),
  status: z.enum(['available', 'maintenance', 'retired']).optional(),
  is_featured: z.boolean().optional(),
  description: z.string().trim().max(3000).nullish(),
  feature_ids: z.array(z.coerce.number().int().positive()).optional(),
});
export const createCarSchema = fields;
export const updateCarSchema = fields.partial();
