import assert from 'node:assert/strict';
import test from 'node:test';
import { recordCreateSchema, recordUpdateSchema, validateUpdateForType } from './schemas.js';

test('typed opportunity accepts numeric amount and ISO close date', () => {
  const parsed = recordCreateSchema.parse({
    recordType: 'opportunity',
    name: 'Expansion',
    amount: 12500.5,
    closeDate: '2026-12-31',
  });
  assert.equal(parsed.recordType, 'opportunity');
  assert.equal(parsed.amount, 12500.5);
});

test('wrong field types are rejected for typed core records', () => {
  assert.equal(
    recordCreateSchema.safeParse({
      recordType: 'opportunity',
      name: 'Expansion',
      amount: '12500',
    }).success,
    false,
  );
  assert.equal(
    recordCreateSchema.safeParse({
      recordType: 'customer',
      name: 'Acme',
      email: 'not-an-email',
    }).success,
    false,
  );
});

test('fields invalid for a record type are rejected before persistence', () => {
  const parsed = recordUpdateSchema.parse({ stage: 'Negotiation' });
  assert.deepEqual(validateUpdateForType('customer', parsed), [
    'stage is not valid for customer records',
  ]);
  assert.deepEqual(validateUpdateForType('opportunity', parsed), []);
});

test('unknown record types are rejected', () => {
  assert.equal(recordCreateSchema.safeParse({ recordType: 'deal', name: 'Fake' }).success, false);
});
