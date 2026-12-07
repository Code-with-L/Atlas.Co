import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateCondition,
  getWorkflowAction,
  listWorkflowActions,
  parseActionInput,
  validateActionDeclaration,
  validateActionOutput,
  WORKFLOW_ACTIONS,
  type WorkflowActionDeclaration,
} from './registry.js';

test('every workflow action declares the full normalized contract', () => {
  assert.ok(listWorkflowActions().length >= 4);
  for (const action of listWorkflowActions()) {
    assert.ok(action.key);
    assert.ok(action.version);
    assert.ok(action.description);
    assert.ok(action.requiredAction);
    assert.ok(action.riskTier);
    assert.ok(action.handlerKey);
    assert.equal(typeof action.approvalRequired, 'boolean');
    assert.equal(typeof action.idempotent, 'boolean');
    assert.equal(getWorkflowAction(action.key), action);
  }
});

test('incomplete action declarations are rejected (AR-052)', () => {
  const valid = getWorkflowAction('crm.record.lookup');
  assert.ok(valid);
  assert.throws(
    () =>
      validateActionDeclaration({
        ...valid,
        requiredAction: undefined,
      } as unknown as WorkflowActionDeclaration),
    /requiredAction/,
  );
});

test('action input schemas reject unexpected and malformed parameters', () => {
  const lookup = getWorkflowAction('crm.record.lookup');
  assert.ok(lookup);
  assert.deepEqual(parseActionInput(lookup, { search: 'Acme', limit: 5 }), {
    search: 'Acme',
    limit: 5,
  });
  assert.throws(() => parseActionInput(lookup, { sql: 'SELECT 1' }), /Invalid input/);
  assert.throws(() => parseActionInput(lookup, { limit: 'many' }), /Invalid input/);
});

test('action outputs are validated', () => {
  const lookup = getWorkflowAction('crm.record.lookup');
  assert.ok(lookup);
  assert.doesNotThrow(() =>
    validateActionOutput(lookup, [
      { id: '11111111-1111-4111-8111-111111111111', name: 'A', type: 'customer' },
    ]),
  );
  assert.throws(() => validateActionOutput(lookup, [{ id: 'bad' }]), /Invalid output/);
});

test('no generic execution, HTTP or provider-owned action is registered', () => {
  for (const key of WORKFLOW_ACTIONS.keys()) {
    assert.doesNotMatch(key, /sql|http|exec|shell|fetch|provider|code/i);
  }
});

test('conditions are typed predicates, never free-form expressions', () => {
  assert.equal(
    evaluateCondition({ field: 'trigger.stage', operator: 'equals', value: 'won' }, 'won'),
    true,
  );
  assert.equal(
    evaluateCondition({ field: 'trigger.stage', operator: 'not_equals', value: 'won' }, 'won'),
    false,
  );
  assert.equal(
    evaluateCondition({ field: 'trigger.count', operator: 'greater_than', value: 2 }, 3),
    true,
  );
  assert.equal(
    evaluateCondition({ field: 'trigger.tags', operator: 'in', value: ['a', 'b'] }, 'b'),
    true,
  );
  assert.equal(
    evaluateCondition({ field: 'trigger.missing', operator: 'exists' }, undefined),
    false,
  );
});
