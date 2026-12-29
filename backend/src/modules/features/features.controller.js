import { createCrudController } from '../../lib/crud.js';
import { featuresService } from './features.service.js';

export const featuresController = createCrudController(featuresService);
