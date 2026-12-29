import { redis } from '../lib/redis.js';
import { AppError } from '../lib/errors.js';

/** Fixed-window limiter stored in Redis, so it also works with several API containers. */
export const rateLimit = ({ name, max, windowSeconds }) => async (req, res, next) => {
  let count = 0;
  try {
    const key = `rate:${name}:${req.ip}`;
    const result = await redis.multi().incr(key).expire(key, windowSeconds, 'NX').exec();
    count = result[0][1];
  } catch {
    // Redis unavailable: let the request through
  }
  if (count > max) throw new AppError(429, 'Too many attempts. Please try again later.');
  next();
};
