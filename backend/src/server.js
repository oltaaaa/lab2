import { createServer } from 'node:http';
import { app } from './app.js';
import { env } from './config/env.js';
import { migrate } from './db/migrate.js';
import { pool } from './db/pool.js';
import { seed } from './db/seed.js';
import { redis } from './lib/redis.js';
import { initSocket } from './realtime/socket.js';

await migrate();
await seed();

const server = createServer(app);
initSocket(server);
server.listen(env.PORT, () => console.log(`API ready on port ${env.PORT}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close();
    server.closeAllConnections();
    Promise.allSettled([pool.end(), redis.quit()]).finally(() => process.exit(0));
  });
}
