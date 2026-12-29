import { createCrudRepo } from '../../lib/crud.js';

export const modelsRepo = createCrudRepo({
  table: 'car_models',
  columns: ['brand_id', 'category_id', 'name', 'seats', 'doors'],
  list: {
    select: 't.id, t.name, t.seats, t.doors, t.brand_id, t.category_id, b.name AS brand, c.name AS category, t.created_at',
    from: 'car_models t JOIN brands b ON b.id = t.brand_id JOIN car_categories c ON c.id = t.category_id',
    search: "concat_ws(' ', b.name, t.name, c.name)",
    filters: { brandId: 't.brand_id = ?::int', categoryId: 't.category_id = ?::int' },
    sorts: { name: 't.name', brand: 'b.name', category: 'c.name', seats: 't.seats', created_at: 't.created_at' },
    defaultSort: 'name',
  },
});
