import { createCrudService } from '../../lib/crud.js';
import { locationsRepo } from './locations.repo.js';

export const locationsService = createCrudService({
  repo: locationsRepo,
  entity: 'location',
  namespace: 'locations',
  alsoInvalidate: ['cars'], // cars show this data too
});
