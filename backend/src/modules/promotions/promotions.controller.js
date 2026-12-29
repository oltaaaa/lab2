import { createCrudController } from '../../lib/crud.js';
import { promotionsService } from './promotions.service.js';

export const promotionsController = {
  ...createCrudController(promotionsService),
  check: async (req, res) => {
    const { code, discount_percent } = await promotionsService.check(req.params.code);
    res.json({ data: { code, discount_percent } });
  },
};
