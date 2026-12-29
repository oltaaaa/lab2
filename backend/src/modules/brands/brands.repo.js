import { createCrudRepo } from '../../lib/crud.js';

export const brandsRepo = createCrudRepo({
  table: 'brands',
  columns: ['name', 'country'],
  list: {
    select: 't.id, t.name, t.country, t.created_at',
    from: 'brands t',
    search: "concat_ws(' ', t.name, t.country)",
    filters: {},
    sorts: { name: 't.name', country: 't.country', created_at: 't.created_at' },
    defaultSort: 'name',
  },
});
