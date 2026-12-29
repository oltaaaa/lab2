import { createCrudService } from '../../lib/crud.js';
import { brandsRepo } from './brands.repo.js';

export const brandsService = createCrudService({
  repo: brandsRepo,
  entity: 'brand',
  namespace: 'brands',
  alsoInvalidate: ['cars'], // cars show this data too
});
