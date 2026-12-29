import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { pool } from './db/pool.js';
import { openapi } from './docs/openapi.js';
import { redis } from './lib/redis.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import modules from './modules/index.js';

export const app = express();
app.set('trust proxy', 1); // one proxy (Nginx) in front, needed for the real client IP

app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
app.use(cors({ origin: env.corsOrigins, credentials: true }));
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());

app.get('/api/health', async (req, res) => {
  const [db, cache] = await Promise.allSettled([pool.query('SELECT 1'), redis.ping()]);
  const ok = db.status === 'fulfilled';
  res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'error', postgres: ok, redis: cache.status === 'fulfilled' });
});
app.get('/api/docs.json', (req, res) => res.json(openapi));
app.use('/api/docs', helmet({ contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } } }), swaggerUi.serve, swaggerUi.setup(openapi));
app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR), { index: false, maxAge: '7d' }));

app.use('/api', modules);
app.use(notFoundHandler);
app.use(errorHandler);
