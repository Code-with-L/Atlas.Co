import assert from 'node:assert/strict';
import test from 'node:test';
import {
  approvalCreateSchema,
  approvalDecisionSchema,
  executionCreateSchema,
  operationSpecSchema,
} from './schemas.js';

const operation = {
  operationType: 'crm.update',
  parameters: { name: 'Acme' },
  resourceType: 'crm_record',
  resourceId: '11111111-1111-4111-8111-111111111111',
  resourceVersion: '1',
  decisionReference: 'decision:1',
  expiresAt: '2026-12-31T00:00:00.000Z',
};

test('operation spec rejects unknown and invalid fields', () => {
  assert.equal(operationSpecSchema.safeParse(operation).success, true);
  assert.equal(operationSpecSchema.safeParse({ ...operation, status: 'approved' }).success, false);
  assert.equal(operationSpecSchema.safeParse({ ...operation, resourceId: 'bad' }).success, false);
});

test('approval request requires idempotency key', () => {
  assert.equal(approvalCreateSchema.safeParse({ operation }).success, false);
  assert.equal(
    approvalCreateSchema.safeParse({ operation, idempotencyKey: 'request-1' }).success,
    true,
  );
});

test('approval decision is limited to approve or reject', () => {
  assert.equal(approvalDecisionSchema.safeParse({ decision: 'approved' }).success, true);
  assert.equal(approvalDecisionSchema.safeParse({ decision: 'maybe' }).success, false);
});

test('execution creation binds an operation and idempotency key', () => {
  assert.equal(
    executionCreateSchema.safeParse({ operation, idempotencyKey: 'exec-1' }).success,
    true,
  );
  assert.equal(executionCreateSchema.safeParse({ operation }).success, false);
});
