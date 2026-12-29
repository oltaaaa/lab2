import { createCrudService } from '../../lib/crud.js';
import { categoriesRepo } from './categories.repo.js';

export const categoriesService = createCrudService({
  repo: categoriesRepo,
  entity: 'category',
  namespace: 'categories',
  alsoInvalidate: ['cars'], // cars show this data too
});
