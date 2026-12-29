import { createCrudRepo } from '../../lib/crud.js';

export const categoriesRepo = createCrudRepo({
  table: 'car_categories',
  columns: ['name', 'description'],
  list: {
    select: 't.id, t.name, t.description, t.created_at',
    from: 'car_categories t',
    search: "concat_ws(' ', t.name, t.description)",
    filters: {},
    sorts: { name: 't.name', created_at: 't.created_at' },
    defaultSort: 'name',
  },
});
