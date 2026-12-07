import assert from 'node:assert/strict';
import test from 'node:test';
import { definitionChecksum, validateDraftSteps, validateTrigger } from './service.js';

test('trigger configuration is restricted per trigger type', () => {
  assert.deepEqual(validateTrigger('manual', undefined), {
    triggerType: 'manual',
    triggerConfig: {},
  });
  assert.equal(
    validateTrigger('record_event', { recordType: 'customer', event: 'created' }).triggerConfig
      .recordType,
    'customer',
  );
  assert.throws(() => validateTrigger('record_event', { webhook: 'https://example.test' }));
  assert.throws(() => validateTrigger('record_event', { event: 'deleted' }));
  assert.throws(() => validateTrigger('schedule', { cron: '* * * * *' }), /5 minutes/);
  assert.throws(() => validateTrigger('internal_event', { event: 'anything' }));
  assert.equal(
    validateTrigger('internal_event', { event: 'workflow.instance.completed' }).triggerType,
    'internal_event',
  );
  assert.doesNotThrow(() => validateTrigger('schedule', { cron: '*/10 * * * *' }));
});

const validSteps = [
  {
    stepKey: 'lookup',
    stepType: 'action' as const,
    actionKey: 'crm.record.lookup',
    config: { search: 'Acme' },
  },
  {
    stepKey: 'check',
    stepType: 'condition' as const,
    condition: { field: 'steps.lookup.output.0.name', operator: 'exists' as const },
  },
  {
    stepKey: 'approve',
    stepType: 'approval' as const,
    actionKey: 'crm.record.update',
    config: {
      recordId: '$ref:trigger.recordId',
      patch: { name: 'Approved' },
    },
  },
  { stepKey: 'done', stepType: 'stop' as const },
];

test('draft steps enforce order, typed references and approval policy', () => {
  assert.doesNotThrow(() => validateDraftSteps({ triggerType: 'manual', steps: validSteps }));
  assert.throws(() => validateDraftSteps({ triggerType: 'manual', steps: [] }));
  assert.throws(() =>
    validateDraftSteps({
      triggerType: 'manual',
      steps: [
        { stepKey: 'dup', stepType: 'stop' },
        { stepKey: 'dup', stepType: 'stop' },
      ],
    }),
  );
  assert.throws(() =>
    validateDraftSteps({
      triggerType: 'manual',
      steps: [{ stepKey: 'x', stepType: 'action', actionKey: 'not.registered', config: {} }],
    }),
  );
  assert.throws(
    () =>
      validateDraftSteps({
        triggerType: 'manual',
        steps: [{ stepKey: 'x', stepType: 'action', actionKey: 'crm.record.update', config: {} }],
      }),
    /approval step/,
  );
  assert.throws(() =>
    validateDraftSteps({
      triggerType: 'manual',
      steps: [
        { stepKey: 'first', stepType: 'stop' },
        {
          stepKey: 'second',
          stepType: 'condition',
          condition: { field: 'steps.later.output.x', operator: 'exists' },
        },
      ],
    }),
  );
  assert.throws(() =>
    validateDraftSteps({
      triggerType: 'manual',
      steps: [
        {
          stepKey: 'forged',
          stepType: 'action',
          actionKey: 'crm.record.lookup',
          config: { search: '$ref:policy.role' },
        },
      ],
    }),
  );
});

test('definition checksum is canonical and changes with the definition', () => {
  const a = definitionChecksum('manual', {}, [{ stepKey: 'a', position: 0 }]);
  const b = definitionChecksum('manual', {}, [{ position: 0, stepKey: 'a' }]);
  const c = definitionChecksum('manual', {}, [{ stepKey: 'b', position: 0 }]);
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.equal(a, b);
  assert.notEqual(a, c);
});
