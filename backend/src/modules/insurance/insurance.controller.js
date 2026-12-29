import { createCrudController } from '../../lib/crud.js';
import { insuranceService } from './insurance.service.js';

export const insuranceController = createCrudController(insuranceService);
