import { pool } from '../../db/pool.js';
import { runList } from '../../lib/listQuery.js';

const list = {
  select: `t.id, t.action, t.entity, t.entity_id, t.old_value, t.new_value, t.ip_address, t.created_at,
           t.user_id, u.first_name || ' ' || u.last_name AS user_name, u.email AS user_email`,
  from: 'audit_logs t LEFT JOIN users u ON u.id = t.user_id',
  search: "concat_ws(' ', t.action, t.entity, t.entity_id, u.first_name, u.last_name, u.email)",
  filters: {
    action: 't.action = ?', entity: 't.entity = ?', userId: 't.user_id = ?::int',
    from: 't.created_at >= ?::date', to: "t.created_at < ?::date + interval '1 day'",
  },
  sorts: { created_at: 't.created_at', action: 't.action', entity: 't.entity' },
  defaultSort: 'created_at',
  defaultOrder: 'desc',
};

export const auditRepo = {
  list: (query) => runList(pool, list, query),
  insert: (r, db = pool) =>
    db.query(
      `INSERT INTO audit_logs (user_id, action, entity, entity_id, old_value, new_value, ip_address, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $1)`,
      [r.userId, r.action, r.entity, r.entityId, r.oldValue, r.newValue, r.ip],
    ),
};
