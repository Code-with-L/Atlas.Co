import assert from 'node:assert/strict';
import test from 'node:test';
import {
  approvalBindingReference,
  buildCanonicalOperation,
  canonicalOperation,
  executionBindingReference,
  fingerprintsMatch,
  operationFingerprint,
  type OperationIntent,
  type ServerOperationContext,
} from './fingerprint.js';

const intent: OperationIntent = {
  operationType: 'crm.update',
  parameters: { name: 'Acme', amount: 100, nested: { b: 2, a: 1 } },
  resourceType: 'crm_record',
  resourceId: '11111111-1111-4111-8111-111111111111',
  resourceVersion: '7',
  agentId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  agentVersion: '1.0.0',
  toolId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  toolVersion: '2.0.0',
};

const server: ServerOperationContext = {
  principalId: '22222222-2222-4222-8222-222222222222',
  tenantId: '33333333-3333-4333-8333-333333333333',
  workspaceId: '44444444-4444-4444-8444-444444444444',
  decisionReference: approvalBindingReference('approval-1'),
  expiresAt: '2026-12-31T00:00:00.000Z',
};

const canonical = () => buildCanonicalOperation(intent, server);

test('canonical form is order-insensitive for object keys', () => {
  const a = canonicalOperation(canonical());
  const b = canonicalOperation(
    buildCanonicalOperation(
      { ...intent, parameters: { nested: { a: 1, b: 2 }, amount: 100, name: 'Acme' } },
      server,
    ),
  );
  assert.equal(a, b);
});

test('caller-owned changes invalidate the fingerprint', () => {
  const original = operationFingerprint(canonical());
  for (const changed of [
    { ...intent, parameters: { ...intent.parameters, amount: 101 } },
    { ...intent, resourceVersion: '8' },
    { ...intent, resourceId: '55555555-5555-4555-8555-555555555555' },
    { ...intent, operationType: 'crm.create' },
    { ...intent, agentVersion: '1.0.1' },
    { ...intent, toolVersion: '2.0.1' },
  ]) {
    assert.equal(
      fingerprintsMatch(original, operationFingerprint(buildCanonicalOperation(changed, server))),
      false,
    );
  }
});

test('server-owned binding fields invalidate the fingerprint', () => {
  const original = operationFingerprint(canonical());
  for (const changed of [
    { ...server, principalId: '66666666-6666-4666-8666-666666666666' },
    { ...server, tenantId: '77777777-7777-4777-8777-777777777777' },
    { ...server, workspaceId: '88888888-8888-4888-8888-888888888888' },
    { ...server, decisionReference: executionBindingReference('approval-1') },
    { ...server, expiresAt: '2027-01-01T00:00:00.000Z' },
  ]) {
    assert.equal(
      fingerprintsMatch(original, operationFingerprint(buildCanonicalOperation(intent, changed))),
      false,
    );
  }
});

test('fingerprints are 64-character SHA-256 digests and include a schema version', () => {
  assert.match(operationFingerprint(canonical()), /^[0-9a-f]{64}$/);
  const value = canonicalOperation(canonical());
  assert.match(value, /"schemaVersion":"d6\.2"/);
});

test('binding references are derived from the server-held idempotency key', () => {
  assert.equal(approvalBindingReference('key-1'), 'approval:key-1');
  assert.equal(executionBindingReference('key-1'), 'execution:key-1');
});
