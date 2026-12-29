import { createCrudController } from '../../lib/crud.js';
import { modelsService } from './models.service.js';

export const modelsController = createCrudController(modelsService);
