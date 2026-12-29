import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validateId } from '../../middleware/validate.js';
import * as controller from './notifications.controller.js';

const router = Router();
router.use(requireAuth);
router.param('id', validateId);

router.get('/', controller.list);
router.patch('/read-all', controller.markAllRead);
router.patch('/:id/read', controller.markRead);

export default router;
