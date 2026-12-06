import assert from 'node:assert/strict';
import test from 'node:test';
import { agentCreateSchema, agentRunCreateSchema, budgetSchema } from './schemas.js';

const agent = {
  name: 'Research Agent',
  instructions: 'Find permitted records.',
  toolKeys: ['crm.record.lookup'],
};

test('agent creation requires a tool allowlist and valid instructions', () => {
  assert.equal(agentCreateSchema.safeParse(agent).success, true);
  assert.equal(agentCreateSchema.safeParse({ ...agent, toolKeys: [] }).success, true);
  assert.equal(agentCreateSchema.safeParse({ ...agent, toolKeys: 'lookup' }).success, false);
  assert.equal(agentCreateSchema.safeParse({ ...agent, instructions: '' }).success, false);
});

test('forged server-owned fields are rejected by strict schemas', () => {
  assert.equal(
    agentCreateSchema.safeParse({
      ...agent,
      principalId: '00000000-0000-0000-0000-000000000099',
      status: 'enabled',
    }).success,
    false,
  );
  assert.equal(
    agentRunCreateSchema.safeParse({
      input: 'find records',
      idempotencyKey: 'run-1',
      userId: '00000000-0000-0000-0000-000000000099',
    }).success,
    false,
  );
});

test('budgets are bounded and reject unknown fields', () => {
  assert.equal(budgetSchema.safeParse({ maxSteps: 3 }).success, true);
  assert.equal(budgetSchema.safeParse({ maxSteps: 0 }).success, false);
  assert.equal(budgetSchema.safeParse({ model: 'gpt-x' }).success, false);
});
