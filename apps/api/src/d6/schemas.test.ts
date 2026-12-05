import assert from 'node:assert/strict';
import test from 'node:test';
import {
  approvalCreateSchema,
  approvalDecisionSchema,
  executionCreateSchema,
  operationIntentSchema,
} from './schemas.js';

const operation = {
  operationType: 'crm.update',
  parameters: { name: 'Acme' },
  resourceType: 'crm_record',
  resourceId: '11111111-1111-4111-8111-111111111111',
  resourceVersion: '1',
};

const FORGED_FIELDS: Readonly<Record<string, unknown>> = {
  principalId: '22222222-2222-4222-8222-222222222222',
  tenantId: '33333333-3333-4333-8333-333333333333',
  workspaceId: '44444444-4444-4444-8444-444444444444',
  decisionReference: 'approval:approval-1',
  expiresAt: '2026-12-31T00:00:00.000Z',
  status: 'approved',
  operation_fingerprint: 'f'.repeat(64),
};

test('operation intent accepts only caller-owned fields', () => {
  assert.equal(operationIntentSchema.safeParse(operation).success, true);
  assert.equal(operationIntentSchema.safeParse({ ...operation, resourceId: 'bad' }).success, false);
  for (const [field, value] of Object.entries(FORGED_FIELDS)) {
    assert.equal(
      operationIntentSchema.safeParse({ ...operation, [field]: value }).success,
      false,
      `client must not supply ${field}`,
    );
  }
});

test('approval request requires an idempotency key and rejects forged fields', () => {
  assert.equal(approvalCreateSchema.safeParse({ operation }).success, false);
  assert.equal(
    approvalCreateSchema.safeParse({ operation, idempotencyKey: 'request-1' }).success,
    true,
  );
  assert.equal(
    approvalCreateSchema.safeParse({
      operation: { ...operation, decisionReference: 'forged' },
      idempotencyKey: 'request-1',
    }).success,
    false,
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
  assert.equal(
    executionCreateSchema.safeParse({
      operation: { ...operation, principalId: FORGED_FIELDS.principalId },
      idempotencyKey: 'exec-1',
    }).success,
    false,
  );
});
