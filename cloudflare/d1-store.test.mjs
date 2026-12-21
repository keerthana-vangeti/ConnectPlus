import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { loadState, saveState } from './d1-store.js';

class TestD1 {
  db = new DatabaseSync(':memory:');
  prepare(sql) {
    return { sql, args: [], bind(...args) { this.args = args; return this; } };
  }
  async batch(statements) {
    this.db.exec('BEGIN');
    try {
      const results = statements.map(({ sql, args }) => {
        if (sql.startsWith('CREATE')) { this.db.exec(sql); return { meta: { changes: 0 } }; }
        const statement = this.db.prepare(sql);
        if (sql.startsWith('SELECT')) return { results: statement.all(...args) };
        return { meta: { changes: Number(statement.run(...args).changes) } };
      });
      this.db.exec('COMMIT');
      return results;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}

test('persists tables, Unicode and large values and rejects stale writes', async () => {
  const db = new TestD1();
  const initial = await loadState(db, { events: [], profiles: [] });
  assert.equal(await saveState(db, initial, initial.data), true);
  const before = await loadState(db, {});
  const changed = structuredClone(before.data);
  changed.events.push({ id: 'one', title: 'Concert ₹ 🎵', description: 'a'.repeat(130000) });
  assert.equal(await saveState(db, before, changed), true);
  assert.equal(await saveState(db, before, { events: [], profiles: [] }), false);
  assert.deepEqual((await loadState(db, {})).data, changed);
  db.db.close();
});
