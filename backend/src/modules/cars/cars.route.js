import { Router } from 'express';
import { optionalAuth, requirePermission } from '../../middleware/auth.js';
import { validateBody, validateId } from '../../middleware/validate.js';
import * as controller from './cars.controller.js';
import { createCarSchema, updateCarSchema } from './cars.schema.js';

const router = Router();
router.param('id', validateId);

router.get('/', optionalAuth, controller.list);
router.get('/:id', optionalAuth, controller.get);
router.get('/:id/availability', controller.availability);
router.post('/', requirePermission('cars.manage'), validateBody(createCarSchema), controller.create);
router.patch('/:id', requirePermission('cars.manage'), validateBody(updateCarSchema), controller.update);
router.delete('/:id', requirePermission('cars.manage'), controller.retire);

export default router;
