import { createCrudService } from '../../lib/crud.js';
import { modelsRepo } from './models.repo.js';

export const modelsService = createCrudService({
  repo: modelsRepo,
  entity: 'car model',
  namespace: 'models',
  alsoInvalidate: ['cars'], // cars show this data too
});
