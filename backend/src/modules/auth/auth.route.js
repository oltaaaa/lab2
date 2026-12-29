import { Router } from 'express';
import { rateLimit } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import * as controller from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.schema.js';

const router = Router();
const limiter = rateLimit({ name: 'auth', max: 30, windowSeconds: 300 });

router.post('/register', limiter, validateBody(registerSchema), controller.register);
router.post('/login', limiter, validateBody(loginSchema), controller.login);
router.post('/refresh', controller.refresh);
router.post('/logout', controller.logout);

export default router;
