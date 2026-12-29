import { createCrudRepo } from '../../lib/crud.js';

export const featuresRepo = createCrudRepo({
  table: 'features',
  columns: ['name'],
  list: {
    select: 't.id, t.name, t.created_at',
    from: 'features t',
    search: "t.name",
    filters: {},
    sorts: { name: 't.name', created_at: 't.created_at' },
    defaultSort: 'name',
  },
});
