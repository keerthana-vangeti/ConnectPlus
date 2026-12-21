import test from 'node:test';
import assert from 'node:assert/strict';
import { createEventSchema, createEvent } from './src/controllers/eventsController.js';
import { store } from './src/services/store.js';
import { withEventDetails } from './src/services/eventDetails.js';

const base = {
  title: 'Campus Art Fair', description: 'A campus art exhibition.',
  category: 'Film & Arts', venue: 'Main Hall',
  starts_at: '2030-05-12T10:00:00Z', ends_at: '2030-05-12T12:00:00Z',
};

test('event fields are validated and defaulted', () => {
  const result = createEventSchema.parse({ ...base, fee_type: 'paid', sponsors: [' Art Club '] });
  assert.equal(result.fee_type, 'paid');
  assert.deepEqual(result.sponsors, ['Art Club']);
  assert.equal(createEventSchema.parse(base).fee_type, 'free');
  assert.equal(createEventSchema.safeParse({ ...base, fee_type: 'other' }).success, false);
  assert.equal(createEventSchema.safeParse({ ...base, sponsors: [''] }).success, false);
});

test('created event includes fee and sponsors', () => {
  const original = store.insert;
  try {
    store.insert = (_table, row) => row;
    let response;
    const res = { status() { return this; }, json(value) { response = value; } };
    createEvent({ validated: createEventSchema.parse({ ...base, fee_type: 'paid', sponsors: ['Art Club'] }), user: { id: 'test' } }, res);
    assert.equal(response.data.event.fee_type, 'paid');
    assert.deepEqual(response.data.event.sponsors, ['Art Club']);
    assert.throws(() => createEvent({ validated: { ...base, starts_at: 'not-a-date' }, user: { id: 'test' } }, res));
  } finally { store.insert = original; }
});

test('legacy events have a free or fixed paid entry label', () => {
  assert.equal(withEventDetails({ id: '22222222-2222-4222-8222-222222222203' }).fee_type, 'free');
  assert.equal(withEventDetails({ id: '22222222-2222-4222-8222-222222222203' }).fee_label, 'Free entry');
  assert.equal(withEventDetails({ id: '22222222-2222-4222-8222-222222222201' }).fee_label, '₹149');
  assert.equal(withEventDetails({ id: 'new', fee_type: 'paid', fee_label: 'Demo fee ₹99' }).fee_label, '₹149');
  const legacy = withEventDetails({ id: 'other' });
  assert.ok(['free', 'paid'].includes(legacy.fee_type));
  assert.ok(legacy.fee_label);
  assert.deepEqual(legacy.sponsors, []);
});
