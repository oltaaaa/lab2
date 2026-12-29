import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import * as controller from './audit.controller.js';

const router = Router();
router.get('/', requirePermission('audit.view'), controller.list);

export default router;
