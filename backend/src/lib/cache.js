import { redis } from './redis.js';

/**
 * Cache-aside with versioned namespaces.
 * Every key contains the namespace version, so invalidate('cars') only has to
 * increase one counter; old keys are never read again and expire by TTL.
 */
export async function cached(namespace, key, ttlSeconds, loader) {
  let fullKey;
  try {
    const version = (await redis.get(`version:${namespace}`)) ?? '0';
    fullKey = `cache:${namespace}:v${version}:${key}`;
    const hit = await redis.get(fullKey);
    if (hit !== null) return JSON.parse(hit);
  } catch {
    return loader();
  }
  const value = await loader();
  if (value !== undefined && value !== null) {
    redis.set(fullKey, JSON.stringify(value), 'EX', ttlSeconds).catch(() => {});
  }
  return value;
}

export async function invalidate(...namespaces) {
  try {
    await Promise.all(namespaces.map((ns) => redis.incr(`version:${ns}`)));
  } catch (err) {
    console.error('Cache invalidation failed:', err.message);
  }
}

/** Stable cache key from a query object. */
export const keyOf = (obj) => JSON.stringify(Object.entries(obj ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)));
