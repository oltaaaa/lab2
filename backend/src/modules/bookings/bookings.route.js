import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.js';
import { validateBody, validateId } from '../../middleware/validate.js';
import * as controller from './bookings.controller.js';
import { cancelSchema, changeStatusSchema, createBookingSchema } from './bookings.schema.js';

const router = Router();
router.param('id', validateId);

router.get('/', requirePermission('bookings.manage'), controller.listAll);
router.get('/mine', requireAuth, controller.listMine);
router.get('/:id', requireAuth, controller.get);
router.post('/', requireAuth, validateBody(createBookingSchema), controller.create);
router.patch('/:id/status', requirePermission('bookings.manage'), validateBody(changeStatusSchema), controller.changeStatus);
router.post('/:id/cancel', requireAuth, validateBody(cancelSchema), controller.cancelMine);

export default router;
