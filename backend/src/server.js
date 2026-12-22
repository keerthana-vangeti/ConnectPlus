import { createApp } from './app.js';
import { config } from './config/env.js';

let persistentStore = null;
if (config.dataMode === 'postgres') {
  const { Pool } = await import('pg');
  const { initializePostgres, createPostgresMiddleware } = await import('./services/postgresStore.js');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await initializePostgres(pool);
  persistentStore = createPostgresMiddleware(pool);
}

const app = createApp({ persistentStore });

app.listen(config.port, () => {
  console.log(
    `[Connect+ API] Running on http://localhost:${config.port}/api/v1 (mode: ${config.dataMode})`
  );
});
