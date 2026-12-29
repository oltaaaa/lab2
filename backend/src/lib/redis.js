import Redis from 'ioredis';
import { env } from '../config/env.js';

// Fail fast instead of queueing: if Redis is down the API falls back to Postgres
export const redis = new Redis(env.REDIS_URL, { enableOfflineQueue: false, maxRetriesPerRequest: 1 });
redis.on('error', (err) => console.error('Redis error:', err.message));
redis.on('ready', () => console.log('Redis connected'));
