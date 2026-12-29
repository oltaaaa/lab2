import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import { validateBody, validateId } from '../../middleware/validate.js';
import { promotionsController as controller } from './promotions.controller.js';
import { createSchema, updateSchema } from './promotions.schema.js';

const router = Router();
router.param('id', validateId);

router.get('/check/:code', requireAuth, rateLimit({ name: 'promo', max: 30, windowSeconds: 300 }), controller.check);
router.get('/', requirePermission('bookings.manage'), controller.list);
router.get('/:id', requirePermission('bookings.manage'), controller.get);
router.post('/', requirePermission('bookings.manage'), validateBody(createSchema), controller.create);
router.patch('/:id', requirePermission('bookings.manage'), validateBody(updateSchema), controller.update);
router.delete('/:id', requirePermission('bookings.manage'), controller.remove);

export default router;
