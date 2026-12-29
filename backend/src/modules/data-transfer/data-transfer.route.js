import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import { uploadData } from '../../middleware/upload.js';
import * as controller from './data-transfer.controller.js';

const router = Router();
router.use(requirePermission('data.transfer'));

router.get('/', controller.list);
router.get('/:dataset/export/:format', controller.exportData);
router.post('/:dataset/import', uploadData, controller.importData);

export default router;
