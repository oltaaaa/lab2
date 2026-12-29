import { createCrudController } from '../../lib/crud.js';
import { extrasService } from './extras.service.js';

export const extrasController = createCrudController(extrasService);
