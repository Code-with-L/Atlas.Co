import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate, type DenyRule } from './policy.js';

const deny = (rule: Partial<DenyRule> & { action: string }): DenyRule => ({
  workspace_id: null,
  user_id: null,
  reason_code: 'test_deny',
  ...rule,
});

test('owner role grants D.2 actions', () => {
  const result = evaluate('owner', undefined, 'user-1', 'membership.manage', []);
  assert.equal(result.allowed, true);
  assert.equal(result.reason, 'granted');
});

test('member role does not grant administrative actions', () => {
  const result = evaluate('member', undefined, 'user-1', 'membership.manage', []);
  assert.equal(result.allowed, false);
  assert.equal(result.reason, 'no_grant');
});

test('explicit deny overrides an owner grant', () => {
  const result = evaluate('owner', undefined, 'user-1', 'workspace.update', [
    deny({ action: 'workspace.update' }),
  ]);
  assert.equal(result.allowed, false);
  assert.equal(result.reason, 'explicit_deny');
});

test('user-scoped deny applies only to the named user', () => {
  const rules = [deny({ action: 'workspace.create', user_id: 'user-1' })];
  assert.equal(evaluate('owner', undefined, 'user-1', 'workspace.create', rules).allowed, false);
  assert.equal(evaluate('owner', undefined, 'user-2', 'workspace.create', rules).allowed, true);
});

test('workspace-scoped deny applies only in that workspace', () => {
  const rules = [deny({ action: 'workspace.update', workspace_id: 'ws-a' })];
  assert.equal(
    evaluate('owner', 'admin', 'user-1', 'workspace.update', rules, 'ws-a').allowed,
    false,
  );
  assert.equal(
    evaluate('owner', 'admin', 'user-1', 'workspace.update', rules, 'ws-b').allowed,
    true,
  );
});

test('members receive CRM read/create/update grants subject to explicit deny', () => {
  assert.equal(evaluate('member', undefined, 'user-1', 'crm.read', []).allowed, true);
  assert.equal(evaluate('member', undefined, 'user-1', 'crm.create', []).allowed, true);
  assert.equal(
    evaluate('owner', undefined, 'user-1', 'crm.update', [
      deny({ action: 'crm.update', reason_code: 'crm_denied' }),
    ]).allowed,
    false,
  );
});

test('members receive work and dashboard reads subject to explicit deny', () => {
  assert.equal(evaluate('member', undefined, 'user-1', 'work.read', []).allowed, true);
  assert.equal(evaluate('member', undefined, 'user-1', 'work.create', []).allowed, true);
  assert.equal(evaluate('member', undefined, 'user-1', 'dashboard.read', []).allowed, true);
  assert.equal(
    evaluate('owner', undefined, 'user-1', 'work.update', [
      deny({ action: 'work.update', reason_code: 'work_denied' }),
    ]).allowed,
    false,
  );
});

test('D6 approval/execution reads are granted but service actions are not browser grants', () => {
  assert.equal(evaluate('member', undefined, 'user-1', 'approval.request', []).allowed, true);
  assert.equal(evaluate('member', undefined, 'user-1', 'approval.read', []).allowed, true);
  assert.equal(evaluate('member', undefined, 'user-1', 'approval.decide', []).allowed, false);
  assert.equal(evaluate('admin', undefined, 'user-1', 'approval.decide', []).allowed, true);
  assert.equal(evaluate('owner', undefined, 'user-1', 'execution.manage', []).allowed, true);
  assert.equal(
    evaluate('owner', undefined, 'user-1', 'durable.manage', [
      deny({ action: 'durable.manage', reason_code: 'worker_denied' }),
    ]).allowed,
    false,
  );
});

test('workspace membership does not widen organisation permissions', () => {
  const result = evaluate('member', 'admin', 'user-1', 'policy.manage', [], 'ws-a');
  assert.equal(result.allowed, false);
});
