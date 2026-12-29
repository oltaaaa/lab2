import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import { uploadImage } from '../../middleware/upload.js';
import { validateBody, validateId } from '../../middleware/validate.js';
import * as controller from './users.controller.js';
import { changePasswordSchema, createUserSchema, updateMeSchema, updateUserSchema } from './users.schema.js';

const router = Router();
router.param('id', validateId);

// The signed-in user
router.get('/me', requireAuth, controller.me);
router.patch('/me', requireAuth, validateBody(updateMeSchema), controller.updateMe);
router.put('/me/password', requireAuth, rateLimit({ name: 'password', max: 10, windowSeconds: 300 }), validateBody(changePasswordSchema), controller.changePassword);
router.put('/me/avatar', requireAuth, uploadImage, controller.setAvatar);

// Administration
router.get('/', requirePermission('users.manage'), controller.list);
router.get('/:id', requirePermission('users.manage'), controller.get);
router.post('/', requirePermission('users.manage'), validateBody(createUserSchema), controller.create);
router.patch('/:id', requirePermission('users.manage'), validateBody(updateUserSchema), controller.update);
router.delete('/:id', requirePermission('users.manage'), controller.deactivate);

export default router;
