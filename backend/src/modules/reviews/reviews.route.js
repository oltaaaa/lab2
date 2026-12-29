import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.js';
import { validateBody, validateId } from '../../middleware/validate.js';
import * as controller from './reviews.controller.js';
import { createReviewSchema, moderateSchema } from './reviews.schema.js';

const router = Router();
router.param('id', validateId);
router.param('carId', validateId);

router.get('/latest', controller.listLatest);
router.get('/car/:carId', controller.listForCar);
router.post('/', requireAuth, validateBody(createReviewSchema), controller.create);
router.get('/', requirePermission('reviews.moderate'), controller.list);
router.patch('/:id', requirePermission('reviews.moderate'), validateBody(moderateSchema), controller.moderate);
router.delete('/:id', requirePermission('reviews.moderate'), controller.remove);

export default router;
