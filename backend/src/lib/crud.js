/**
 * Building blocks for simple catalog modules (brands, locations, extras...).
 * Each module still has its own route / controller / service / repo and can
 * override or extend any of these functions.
 */
import { pool } from '../db/pool.js';
import { runList } from './listQuery.js';
import { cached, invalidate, keyOf } from './cache.js';
import { notFound } from './errors.js';
import { actorOf } from './actor.js';
import * as audit from '../modules/audit/audit.service.js';

export function createCrudRepo({ table, columns, list }) {
  const pick = (data) => columns.filter((c) => data[c] !== undefined);
  return {
    list: (query, scope, db = pool) => runList(db, list, query, scope),

    async findById(id, db = pool) {
      const { rows } = await db.query(`SELECT ${list.select} FROM ${list.from} WHERE t.id = $1`, [id]);
      return rows[0];
    },

    async create(data, userId, db = pool) {
      const cols = pick(data);
      const { rows } = await db.query(
        `INSERT INTO ${table} (${[...cols, 'created_by', 'updated_by'].join(', ')})
         VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}${cols.length ? ', ' : ''}$${cols.length + 1}, $${cols.length + 1})
         RETURNING id`,
        [...cols.map((c) => data[c]), userId],
      );
      return this.findById(rows[0].id, db);
    },

    async update(id, data, userId, db = pool) {
      const cols = pick(data);
      await db.query(
        `UPDATE ${table} SET ${cols.map((c, i) => `${c} = $${i + 3}, `).join('')} updated_by = $2 WHERE id = $1`,
        [id, userId, ...cols.map((c) => data[c])],
      );
      return this.findById(id, db);
    },

    async remove(id, db = pool) {
      await db.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
    },
  };
}

export function createCrudService({ repo, entity, namespace, alsoInvalidate = [] }) {
  const clear = () => invalidate(namespace, ...alsoInvalidate);
  const service = {
    list: (query) => cached(namespace, `list:${keyOf(query)}`, 300, () => repo.list(query)),

    async get(id) {
      const row = await repo.findById(id);
      if (!row) throw notFound(entity);
      return row;
    },

    async create(data, actor) {
      const row = await repo.create(data, actor.id);
      await audit.record({ actor, action: 'create', entity, entityId: row.id, newValue: row });
      await clear();
      return row;
    },

    async update(id, data, actor) {
      const before = await service.get(id);
      const row = await repo.update(id, data, actor.id);
      await audit.record({ actor, action: 'update', entity, entityId: id, oldValue: before, newValue: row });
      await clear();
      return row;
    },

    async remove(id, actor) {
      const before = await service.get(id);
      await repo.remove(id);
      await audit.record({ actor, action: 'delete', entity, entityId: id, oldValue: before });
      await clear();
    },
  };
  return service;
}

export function createCrudController(service) {
  return {
    list: async (req, res) => res.json(await service.list(req.query)),
    get: async (req, res) => res.json({ data: await service.get(req.params.id) }),
    create: async (req, res) => res.status(201).json({ data: await service.create(req.body, actorOf(req)) }),
    update: async (req, res) => res.json({ data: await service.update(req.params.id, req.body, actorOf(req)) }),
    remove: async (req, res) => {
      await service.remove(req.params.id, actorOf(req));
      res.status(204).end();
    },
  };
}
