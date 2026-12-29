import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import { validateBody, validateId } from '../../middleware/validate.js';
import * as controller from './maintenance.controller.js';
import { createSchema, updateSchema } from './maintenance.schema.js';

const router = Router();
router.use(requirePermission('maintenance.manage'));
router.param('id', validateId);

router.get('/', controller.list);
router.post('/', validateBody(createSchema), controller.create);
router.patch('/:id', validateBody(updateSchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
