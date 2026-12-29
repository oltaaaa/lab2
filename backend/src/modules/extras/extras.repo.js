import { createCrudRepo } from '../../lib/crud.js';

export const extrasRepo = createCrudRepo({
  table: 'extras',
  columns: ['name', 'description', 'price_per_day'],
  list: {
    select: 't.id, t.name, t.description, t.price_per_day, t.created_at',
    from: 'extras t',
    search: "concat_ws(' ', t.name, t.description)",
    filters: { minPrice: 't.price_per_day >= ?::numeric', maxPrice: 't.price_per_day <= ?::numeric' },
    sorts: { name: 't.name', price_per_day: 't.price_per_day', created_at: 't.created_at' },
    defaultSort: 'name',
  },
});
