import { createCrudRepo } from '../../lib/crud.js';

const crud = createCrudRepo({
  table: 'maintenance_records',
  columns: ['car_id', 'type', 'description', 'cost', 'scheduled_date', 'status'],
  list: {
    select: `t.id, t.car_id, t.type, t.description, t.cost, t.scheduled_date, t.status, t.created_at,
             b.name || ' ' || m.name AS car, c.plate_number`,
    from: 'maintenance_records t JOIN cars c ON c.id = t.car_id JOIN car_models m ON m.id = c.model_id JOIN brands b ON b.id = m.brand_id',
    search: "concat_ws(' ', t.type, t.description, b.name, m.name, c.plate_number)",
    filters: {
      status: 't.status = ?', carId: 't.car_id = ?::int', from: 't.scheduled_date >= ?::date', to: 't.scheduled_date <= ?::date',
      minCost: 't.cost >= ?::numeric', maxCost: 't.cost <= ?::numeric',
    },
    sorts: { scheduled_date: 't.scheduled_date', cost: 't.cost', status: 't.status', created_at: 't.created_at' },
    defaultSort: 'scheduled_date',
    defaultOrder: 'desc',
  },
});

export const maintenanceRepo = {
  ...crud,
  openCount: async (carId, db) =>
    (await db.query("SELECT count(*) AS n FROM maintenance_records WHERE car_id = $1 AND status = 'in_progress'", [carId])).rows[0].n,
};
