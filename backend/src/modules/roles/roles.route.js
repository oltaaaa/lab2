import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import { validateBody, validateId } from '../../middleware/validate.js';
import * as controller from './roles.controller.js';
import { createRoleSchema, updateRoleSchema } from './roles.schema.js';

const router = Router();
router.use(requirePermission('roles.manage'));
router.param('id', validateId);

router.get('/', controller.list);
router.get('/permissions', controller.permissions);
router.post('/', validateBody(createRoleSchema), controller.create);
router.patch('/:id', validateBody(updateRoleSchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
