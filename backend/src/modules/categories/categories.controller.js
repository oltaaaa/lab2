import { createCrudController } from '../../lib/crud.js';
import { categoriesService } from './categories.service.js';

export const categoriesController = createCrudController(categoriesService);
