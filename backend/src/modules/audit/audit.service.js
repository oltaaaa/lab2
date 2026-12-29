import { auditRepo } from './audit.repo.js';

const json = (v) => (v === undefined || v === null ? null : JSON.stringify(v));

/** Records one critical action. Pass `db` to save it in the same transaction as the change. */
export const record = ({ actor, action, entity, entityId, oldValue, newValue }, db) =>
  auditRepo.insert(
    {
      userId: actor?.id ?? null, action, entity, entityId: entityId === undefined ? null : String(entityId),
      oldValue: json(oldValue), newValue: json(newValue), ip: actor?.ip ?? null,
    },
    db,
  );

export const list = (query) => auditRepo.list(query);
