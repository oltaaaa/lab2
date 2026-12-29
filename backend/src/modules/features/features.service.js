import { createCrudService } from '../../lib/crud.js';
import { featuresRepo } from './features.repo.js';

export const featuresService = createCrudService({
  repo: featuresRepo,
  entity: 'feature',
  namespace: 'features',
  alsoInvalidate: ['cars'], // cars show this data too
});
