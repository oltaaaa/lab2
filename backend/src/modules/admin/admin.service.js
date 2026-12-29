import { cached } from '../../lib/cache.js';
import { adminRepo } from './admin.repo.js';

/** Heavy aggregate queries: cached in Redis and cleared whenever a booking, payment or car changes. */
export const dashboard = () =>
  cached('dashboard', 'all', 60, async () => {
    const [totals, revenueByMonth, bookingsByStatus, topCars] = await Promise.all([
      adminRepo.totals(), adminRepo.revenueByMonth(), adminRepo.bookingsByStatus(), adminRepo.topCars(),
    ]);
    return { totals, revenueByMonth, bookingsByStatus, topCars };
  });
