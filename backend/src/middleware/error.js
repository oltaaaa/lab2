import { ZodError } from 'zod';
import multer from 'multer';

const PG_ERRORS = {
  23505: [409, 'A record with the same unique value already exists'],
  23503: [409, 'This record is used by, or refers to, another record that prevents the change'],
  23514: [400, 'A value is outside the allowed range'],
  23502: [400, 'A required value is missing'],
  '23P01': [409, 'The car is already booked for these dates'],
  '22P02': [400, 'A value has the wrong format'],
  22003: [400, 'A number is out of range'],
  22007: [400, 'Invalid date'],
  22008: [400, 'Invalid date'],
  '22021': [400, 'Invalid characters in input'],
};

export const notFoundHandler = (req, res) => res.status(404).json({ error: { message: 'Endpoint not found' } });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = err.status ?? 500;
  let message = err.message;
  let details = err.details;
  if (err instanceof ZodError) {
    status = 400;
    message = 'Please check the submitted data';
    details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  } else if (err instanceof multer.MulterError) {
    status = 400;
  } else if (PG_ERRORS[err.code]) {
    [status, message] = PG_ERRORS[err.code];
  }
  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on the server';
  }
  res.status(status).json({ error: { message, details } });
}
