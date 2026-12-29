import { z } from 'zod';

/** Validates and replaces req.body; unknown fields are removed. */
export const validateBody = (schema) => (req, res, next) => {
  req.body = schema.parse(req.body ?? {});
  next();
};

const id = z.coerce.number().int().positive().max(2147483647);
/** Validates numeric route params such as /:id */
export const validateId = (req, res, next, value, name) => {
  req.params[name] = id.parse(value);
  next();
};
