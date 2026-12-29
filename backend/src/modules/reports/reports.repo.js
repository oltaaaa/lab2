import { pool } from '../../db/pool.js';

export const reportsRepo = {
  /** source comes from reports.definitions.js; r was validated against it */
  async run(source, r) {
    const params = [r.from, r.to];
    let where = `${source.date} BETWEEN $1::date AND $2::date`;
    if (r.status) where += ` AND ${source.status.sql} = $${params.push(r.status)}`;
    const metrics = r.metrics.map((m, i) => `${source.metrics[m][1]} AS m${i}`);
    const sortColumn = !r.sort || r.sort === 'dimension' ? 1 : r.metrics.indexOf(r.sort) + 2;
    const { rows } = await pool.query(
      `SELECT ${source.dimensions[r.dimension][1]} AS dimension, ${metrics.join(', ')}
       FROM ${source.from} WHERE ${where} GROUP BY 1 ORDER BY ${sortColumn} ${r.order === 'desc' ? 'DESC' : 'ASC'}, 1 LIMIT 5000`,
      params,
    );
    return rows;
  },
};
