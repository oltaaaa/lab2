import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import * as controller from './admin.controller.js';

const router = Router();
router.get('/dashboard', requirePermission('dashboard.view'), controller.dashboard);

export default router;
