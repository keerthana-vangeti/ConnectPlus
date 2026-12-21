import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureCalendarSamples } from './src/services/store.js';

test('calendar samples are added once without changing existing events', () => {
  const existing = { id: 'existing', title: 'Existing event' };
  const data = { events: [existing] };
  assert.equal(ensureCalendarSamples(data), true);
  assert.equal(data.events[0], existing);
  assert.deepEqual(data.events.slice(1).map(event => event.title), [
    'Canvas & Chai Workshop', 'City Lights Quiz Night',
  ]);
  for (const event of data.events.slice(1)) {
    assert.ok(new Date(event.ends_at) > new Date(event.starts_at));
    assert.ok(['free', 'paid'].includes(event.fee_type));
  }
  data.events.pop();
  assert.equal(ensureCalendarSamples(data), false);
  assert.equal(data.events.length, 2);
});
