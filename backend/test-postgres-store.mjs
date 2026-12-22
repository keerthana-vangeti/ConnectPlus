import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createPostgresMiddleware, initializePostgres } from './src/services/postgresStore.js';
import { store } from './src/services/store.js';

test('Postgres request storage saves before responding and reports conflicts', async () => {
  const pool = {
    state: { revision: '0', data: { events: [], profiles: [], seed_versions: ['calendar-samples-v1'] } },
    conflict: false,
    async query(sql, values) {
      if (sql.startsWith('CREATE TABLE')) return {};
      if (sql.startsWith('SELECT id')) return { rowCount: 1 };
      if (sql.startsWith('SELECT revision')) return { rowCount: 1, rows: [structuredClone(this.state)] };
      if (sql.startsWith('UPDATE')) {
        if (this.conflict || values[1] !== this.state.revision) return { rowCount: 0 };
        this.state = { revision: String(Number(this.state.revision) + 1), data: JSON.parse(values[0]) };
        return { rowCount: 1 };
      }
      throw new Error('Unexpected query');
    },
  };
  await initializePostgres(pool);
  const app = express();
  app.use(createPostgresMiddleware(pool));
  app.post('/events', (_req, res) => { store.insert('events', { id: 'test', title: 'Test' }); res.json({ success: true }); });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/events`;
    assert.equal((await fetch(url, { method: 'POST' })).status, 200);
    assert.equal(pool.state.data.events.length, 4);
    assert.ok(pool.state.data.events.some(event => event.id === 'test'));
    assert.ok(pool.state.data.seed_versions.includes('calendar-samples-v2'));
    pool.conflict = true;
    const conflict = await fetch(url, { method: 'POST' });
    assert.equal(conflict.status, 409);
    assert.equal((await conflict.json()).success, false);
    assert.equal(pool.state.data.events.length, 4);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
