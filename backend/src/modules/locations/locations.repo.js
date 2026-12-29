import { createCrudRepo } from '../../lib/crud.js';

export const locationsRepo = createCrudRepo({
  table: 'locations',
  columns: ['name', 'city', 'address', 'phone'],
  list: {
    select: 't.id, t.name, t.city, t.address, t.phone, t.created_at',
    from: 'locations t',
    search: "concat_ws(' ', t.name, t.city, t.address)",
    filters: { city: 't.city = ?' },
    sorts: { name: 't.name', city: 't.city', created_at: 't.created_at' },
    defaultSort: 'name',
  },
});
