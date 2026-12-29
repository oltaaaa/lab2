import { createCrudController } from '../../lib/crud.js';
import { locationsService } from './locations.service.js';

export const locationsController = createCrudController(locationsService);
