import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.js';
import { validateBody, validateId } from '../../middleware/validate.js';
import * as controller from './messages.controller.js';
import { sendSchema } from './messages.schema.js';

const router = Router();
router.param('customerId', validateId);

router.get('/mine', requireAuth, controller.myThread);
router.post('/mine', requireAuth, validateBody(sendSchema), controller.send);
router.get('/threads', requirePermission('chat.support'), controller.threads);
router.get('/threads/:customerId', requirePermission('chat.support'), controller.openThread);
router.post('/threads/:customerId', requirePermission('chat.support'), validateBody(sendSchema), controller.reply);

export default router;
