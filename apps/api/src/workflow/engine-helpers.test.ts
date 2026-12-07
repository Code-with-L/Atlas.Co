import assert from 'node:assert/strict';
import test from 'node:test';
import { backoffDelayMs, classifyFailure, resolveConfig } from './engine.js';
import { conflict } from '../http/errors.js';

test('full-jitter backoff is capped and bounded', () => {
  assert.equal(
    backoffDelayMs(1, () => 1, 1000, 60000),
    1000,
  );
  assert.equal(
    backoffDelayMs(2, () => 1, 1000, 60000),
    2000,
  );
  assert.equal(
    backoffDelayMs(10, () => 1, 1000, 60000),
    60000,
  );
  assert.equal(
    backoffDelayMs(3, () => 0, 1000, 60000),
    0,
  );
  const delay = backoffDelayMs(3, () => 0.5, 1000, 60000);
  assert.ok(delay > 0 && delay <= 4000);
});

test('failure classification distinguishes transient infrastructure errors', () => {
  assert.equal(
    classifyFailure(Object.assign(new Error('deadlock'), { code: '40P01' })),
    'transient',
  );
  assert.equal(classifyFailure(Object.assign(new Error('reset'), { code: '57P01' })), 'transient');
  assert.equal(classifyFailure(conflict('bad state')), 'permanent');
  assert.equal(classifyFailure(new Error('validation failed')), 'permanent');
});

test('config references resolve trigger and prior step outputs only', () => {
  const references = {
    trigger: { recordId: 'rec-1', nested: { stage: 'won' } },
    steps: { first: { output: { taskId: 'task-1' } } },
  };
  assert.deepEqual(resolveConfig('$ref:trigger.recordId', references), 'rec-1');
  assert.deepEqual(resolveConfig('$ref:trigger.nested.stage', references), 'won');
  assert.deepEqual(resolveConfig('$ref:steps.first.output.taskId', references), 'task-1');
  assert.deepEqual(resolveConfig({ a: '$ref:trigger.recordId', b: [1, 2] }, references), {
    a: 'rec-1',
    b: [1, 2],
  });
  assert.throws(() => resolveConfig('$ref:policy.role', references));
  assert.equal(resolveConfig('$ref:trigger.missing', references), undefined);
});
