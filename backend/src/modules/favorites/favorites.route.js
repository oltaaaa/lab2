import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validateId } from '../../middleware/validate.js';
import * as controller from './favorites.controller.js';

const router = Router();
router.use(requireAuth);
router.param('carId', validateId);

router.get('/', controller.list);
router.put('/:carId', controller.add);
router.delete('/:carId', controller.remove);

export default router;
