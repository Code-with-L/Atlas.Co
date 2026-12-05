import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canonicalOperation,
  fingerprintsMatch,
  operationFingerprint,
  type OperationSpec,
} from './fingerprint.js';

const base: OperationSpec = {
  operationType: 'crm.update',
  parameters: { name: 'Acme', amount: 100, nested: { b: 2, a: 1 } },
  resourceType: 'crm_record',
  resourceId: '11111111-1111-4111-8111-111111111111',
  resourceVersion: '7',
  principalId: '22222222-2222-4222-8222-222222222222',
  tenantId: '33333333-3333-4333-8333-333333333333',
  workspaceId: '44444444-4444-4444-8444-444444444444',
  decisionReference: 'decision:1',
  expiresAt: '2026-12-31T00:00:00.000Z',
};

test('canonical form is order-insensitive for object keys', () => {
  const a = canonicalOperation(base);
  const b = canonicalOperation({
    ...base,
    parameters: { nested: { a: 1, b: 2 }, amount: 100, name: 'Acme' },
  });
  assert.equal(a, b);
});

test('parameter change invalidates the fingerprint', () => {
  const original = operationFingerprint(base);
  const changed = operationFingerprint({
    ...base,
    parameters: { ...base.parameters, amount: 101 },
  });
  assert.equal(fingerprintsMatch(original, changed), false);
});

test('resource version, principal, tenant and expiry changes invalidate the fingerprint', () => {
  const original = operationFingerprint(base);
  for (const changed of [
    { ...base, resourceVersion: '8' },
    { ...base, principalId: '55555555-5555-4555-8555-555555555555' },
    { ...base, tenantId: '66666666-6666-4666-8666-666666666666' },
    { ...base, expiresAt: '2027-01-01T00:00:00.000Z' },
  ]) {
    assert.equal(fingerprintsMatch(original, operationFingerprint(changed)), false);
  }
});

test('fingerprints are 64-character SHA-256 digests', () => {
  const value = operationFingerprint(base);
  assert.match(value, /^[0-9a-f]{64}$/);
});
