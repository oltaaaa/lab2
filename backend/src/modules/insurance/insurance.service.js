import { createCrudService } from '../../lib/crud.js';
import { insuranceRepo } from './insurance.repo.js';

export const insuranceService = createCrudService({
  repo: insuranceRepo,
  entity: 'insurance plan',
  namespace: 'insurance',
});
