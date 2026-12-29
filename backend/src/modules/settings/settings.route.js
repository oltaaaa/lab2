import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as controller from './settings.controller.js';
import { updateSettingSchema } from './settings.schema.js';

const router = Router();
router.get('/public', controller.listPublic);
router.get('/', requirePermission('settings.manage'), controller.list);
router.put('/:key', requirePermission('settings.manage'), validateBody(updateSettingSchema), controller.update);

export default router;
