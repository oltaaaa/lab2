import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import { validateBody, validateId } from '../../middleware/validate.js';
import * as controller from './payments.controller.js';
import { createPaymentSchema } from './payments.schema.js';

const router = Router();
router.use(requirePermission('payments.manage'));
router.param('id', validateId);

router.get('/', controller.list);
router.post('/', validateBody(createPaymentSchema), controller.create);
router.post('/:id/refund', controller.refund);

export default router;
