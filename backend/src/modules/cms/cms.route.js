import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import * as controller from './cms.controller.js';

const router = Router();
router.get('/', controller.getAll);
router.put('/:key', requirePermission('cms.manage'), controller.update); // validated per block in the service

export default router;
