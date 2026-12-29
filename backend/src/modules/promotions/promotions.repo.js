import { createCrudRepo } from '../../lib/crud.js';
import { pool } from '../../db/pool.js';

const crud = createCrudRepo({
  table: 'promotions',
  columns: ['code', 'description', 'discount_percent', 'valid_from', 'valid_to', 'is_active'],
  list: {
    select: 't.id, t.code, t.description, t.discount_percent, t.valid_from, t.valid_to, t.is_active, t.created_at',
    from: 'promotions t',
    search: "concat_ws(' ', t.code, t.description)",
    filters: { isActive: 't.is_active = ?::boolean' },
    sorts: { code: 't.code', discount_percent: 't.discount_percent', valid_to: 't.valid_to', created_at: 't.created_at' },
    defaultSort: 'valid_to',
    defaultOrder: 'desc',
  },
});

export const promotionsRepo = {
  ...crud,
  async findValid(code, date, db = pool) {
    const { rows } = await db.query(
      `SELECT id, code, discount_percent FROM promotions
       WHERE code = upper($1) AND is_active AND $2::date BETWEEN valid_from AND valid_to`,
      [code, date],
    );
    return rows[0];
  },
};
