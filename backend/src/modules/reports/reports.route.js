import { Router } from 'express';
import { requirePermission } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as controller from './reports.controller.js';
import { reportSchema } from './reports.schema.js';

const router = Router();
router.use(requirePermission('reports.view'));

router.get('/options', controller.options);
router.post('/run', validateBody(reportSchema), controller.run);
router.post('/export/:format', validateBody(reportSchema), controller.exportReport);

export default router;
