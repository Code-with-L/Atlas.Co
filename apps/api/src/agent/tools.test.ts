import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getTool,
  listTools,
  parseToolInput,
  validateToolDeclaration,
  validateToolOutput,
  TOOL_REGISTRY,
  type ToolDeclaration,
} from './tools.js';

test('every registered tool declares the full normalized contract', () => {
  assert.ok(listTools().length >= 4);
  for (const tool of listTools()) {
    assert.ok(tool.key);
    assert.ok(tool.version);
    assert.ok(tool.description);
    assert.ok(tool.requiredAction);
    assert.ok(tool.riskTier);
    assert.ok(tool.handlerKey);
    assert.equal(typeof tool.approvalRequired, 'boolean');
    assert.equal(typeof tool.idempotent, 'boolean');
    assert.equal(getTool(tool.key), tool);
  }
});

test('incomplete declarations are rejected', () => {
  const valid = getTool('crm.record.lookup');
  assert.ok(valid);
  const incomplete = { ...valid, handlerKey: '' } as ToolDeclaration;
  assert.throws(() => validateToolDeclaration(incomplete), /handlerKey/);
});

test('tool input schemas reject unexpected and malformed fields', () => {
  const lookup = getTool('crm.record.lookup');
  assert.ok(lookup);
  assert.deepEqual(parseToolInput(lookup, { search: 'Acme', limit: 5 }), {
    search: 'Acme',
    limit: 5,
  });
  assert.throws(
    () => parseToolInput(lookup, { search: 'Acme', sql: 'DROP TABLE' }),
    /Invalid input/,
  );
  assert.throws(() => parseToolInput(lookup, { limit: 'many' }), /Invalid input/);
  const update = getTool('crm.record.update');
  assert.ok(update);
  assert.throws(
    () => parseToolInput(update, { recordId: 'not-a-uuid', patch: { name: 'x' } }),
    /Invalid input/,
  );
});

test('tool outputs are validated against the declared contract', () => {
  const lookup = getTool('crm.record.lookup');
  assert.ok(lookup);
  assert.doesNotThrow(() =>
    validateToolOutput(lookup, [
      { id: '11111111-1111-4111-8111-111111111111', name: 'A', type: 'customer' },
    ]),
  );
  assert.throws(() => validateToolOutput(lookup, [{ id: 'bad' }]), /Invalid output/);
});

test('no generic execution or provider-owned tool is registered', () => {
  const keys = [...TOOL_REGISTRY.keys()];
  for (const key of keys) {
    assert.doesNotMatch(key, /sql|http|exec|shell|fetch|provider/i);
  }
});
