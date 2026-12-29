/**
 * Advanced search shared by every list: full-text search + filters + sorting + pagination.
 * SQL fragments come only from the config in our code; user values are always parameters.
 *
 * cfg = { select, from, search, filters: {name: 'col = ?::int'}, sorts: {name: 'col'}, defaultSort, defaultOrder }
 * scope = [[sql, ...values]] : conditions forced by the service (for example "only my bookings")
 */
export async function runList(db, cfg, query = {}, scope = []) {
  const params = [];
  const where = [];
  const add = (sql, ...values) => {
    const indexes = values.map((v) => params.push(v));
    let i = 0;
    where.push(sql.replace(/\?/g, () => `$${indexes.length === 1 ? indexes[0] : indexes[i++]}`));
  };

  for (const [sql, ...values] of scope) add(sql, ...values);

  const q = text(query.q);
  if (q && cfg.search) {
    add(
      `(to_tsvector('simple', ${cfg.search}) @@ websearch_to_tsquery('simple', ?) OR ${cfg.search} ILIKE ?)`,
      q,
      `%${q.replace(/[\\%_]/g, '\\$&')}%`,
    );
  }
  for (const [name, sql] of Object.entries(cfg.filters ?? {})) {
    const value = text(query[name]);
    if (value) add(sql, value);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const page = clamp(query.page, 1, 100000, 1);
  const limit = clamp(query.limit, 1, cfg.maxLimit ?? 100, 20);
  const sortKey = Object.hasOwn(cfg.sorts, text(query.sort)) ? text(query.sort) : cfg.defaultSort;
  const order = (text(query.order) || cfg.defaultOrder || 'asc').toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  const [rows, count] = await Promise.all([
    db.query(
      `SELECT ${cfg.select} FROM ${cfg.from} ${whereSql}
       ORDER BY ${cfg.sorts[sortKey]} ${order} NULLS LAST, t.id ${order}
       LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params,
    ),
    db.query(`SELECT count(*) AS total FROM ${cfg.from} ${whereSql}`, params),
  ]);
  const total = count.rows[0].total;
  return { data: rows.rows, meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
}

const text = (v) => String((Array.isArray(v) ? v.at(-1) : v) ?? '').trim();
const clamp = (v, min, max, fallback) => {
  const n = Number.parseInt(text(v), 10);
  return Number.isNaN(n) ? fallback : Math.min(max, Math.max(min, n));
};
