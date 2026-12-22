import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import { createPostgresTable } from '../src/services/postgresStore.js';
import { ensureCalendarSamples } from '../src/services/store.js';

const file = process.argv[2];
if (!file || !process.env.DATABASE_URL) {
  throw new Error('Provide a JSON backup path and DATABASE_URL.');
}
const data = JSON.parse(await readFile(file, 'utf8'));
if (!Array.isArray(data.events) || !Array.isArray(data.profiles)) {
  throw new Error('The backup must contain events and profiles.');
}
ensureCalendarSamples(data);
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  await createPostgresTable(pool);
  const result = await pool.query(
    'INSERT INTO connect_app_state (id, revision, data) VALUES (1, 0, $1::jsonb) ON CONFLICT (id) DO NOTHING',
    [JSON.stringify(data)],
  );
  if (!result.rowCount) throw new Error('Database already contains application data. Nothing was overwritten.');
  console.log('Backup imported.');
} finally {
  await pool.end();
}
