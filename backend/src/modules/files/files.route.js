import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import { uploadImage } from '../../middleware/upload.js';
import { validateId } from '../../middleware/validate.js';
import * as controller from './files.controller.js';

const router = Router();
router.param('id', validateId);
router.param('carId', validateId);

router.post('/cars/:carId', requirePermission('cars.manage'), uploadImage, controller.addCarPhoto);
router.delete('/:id', requirePermission('cars.manage'), controller.removeCarPhoto);

export default router;
