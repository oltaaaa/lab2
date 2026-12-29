import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import { validateBody, validateId } from '../../middleware/validate.js';
import { categoriesController as controller } from './categories.controller.js';
import { createSchema, updateSchema } from './categories.schema.js';

const router = Router();
router.param('id', validateId);

router.get('/', controller.list);
router.get('/:id', controller.get);
router.post('/', requirePermission('cars.manage'), validateBody(createSchema), controller.create);
router.patch('/:id', requirePermission('cars.manage'), validateBody(updateSchema), controller.update);
router.delete('/:id', requirePermission('cars.manage'), controller.remove);

export default router;
