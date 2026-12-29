import { createCrudService } from '../../lib/crud.js';
import { extrasRepo } from './extras.repo.js';

export const extrasService = createCrudService({
  repo: extrasRepo,
  entity: 'extra',
  namespace: 'extras',
});
