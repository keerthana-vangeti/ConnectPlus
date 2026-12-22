import { buildSeedData, createRequestStore, ensureCalendarSamples, runWithStore } from './store.js';

export async function createPostgresTable(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS connect_app_state (
    id INTEGER PRIMARY KEY, revision BIGINT NOT NULL, data JSONB NOT NULL
  )`);
}

export async function initializePostgres(pool) {
  await createPostgresTable(pool);
  const existing = await pool.query('SELECT id FROM connect_app_state WHERE id = 1');
  if (!existing.rowCount) {
    const seed = buildSeedData();
    ensureCalendarSamples(seed);
    await pool.query(
      'INSERT INTO connect_app_state (id, revision, data) VALUES (1, 0, $1::jsonb) ON CONFLICT (id) DO NOTHING',
      [JSON.stringify(seed)],
    );
  }
}

// The controllers use a synchronous request store. Save its changes before
// sending the response, using the revision to avoid overwriting another request.
export function createPostgresMiddleware(pool) {
  return async (req, res, next) => {
    try {
      const result = await pool.query('SELECT revision, data FROM connect_app_state WHERE id = 1');
      if (!result.rowCount) throw new Error('Application state unavailable');
      const { revision, data } = result.rows[0];
      const store = createRequestStore(data);
      if (ensureCalendarSamples(data)) store.persist();
      const end = res.end;
      res.end = function (...args) {
        if (!store.dirty) return end.apply(this, args);
        const response = this;
        pool.query(
          'UPDATE connect_app_state SET data = $1::jsonb, revision = revision + 1 WHERE id = 1 AND revision = $2',
          [JSON.stringify(data), revision],
        ).then(({ rowCount }) => {
          if (rowCount) return end.apply(response, args);
          return fail(409, 'Data changed. Please try again.');
        }).catch(() => fail(503, 'Service temporarily unavailable.'));
        function fail(status, message) {
          if (response.headersSent) return end.call(response);
          response.statusCode = status;
          response.removeHeader('Content-Length');
          response.removeHeader('ETag');
          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          return end.call(response, JSON.stringify({ success: false, error: { message } }));
        }
        return response;
      };
      runWithStore(store, next);
    } catch (error) {
      next(error);
    }
  };
}
