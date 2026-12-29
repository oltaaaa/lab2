import { createCrudService } from '../../lib/crud.js';
import { badRequest } from '../../lib/errors.js';
import { today } from '../../lib/dates.js';
import { promotionsRepo } from './promotions.repo.js';

export const promotionsService = {
  ...createCrudService({ repo: promotionsRepo, entity: 'promotion', namespace: 'promotions' }),

  /** Used by the booking form and again when the booking is saved. */
  async check(code, db) {
    const promo = await promotionsRepo.findValid(code, today(), db);
    if (!promo) throw badRequest('This promo code is not valid');
    return promo;
  },
};
