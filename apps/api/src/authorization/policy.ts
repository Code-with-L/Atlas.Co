export const ACTIONS = [
  'organization.create',
  'organization.read',
  'organization.update',
  'workspace.read',
  'workspace.create',
  'workspace.update',
  'workspace.select',
  'membership.read',
  'membership.manage',
  'policy.manage',
  'audit.read',
  'crm.read',
  'crm.create',
  'crm.update',
  'work.read',
  'work.create',
  'work.update',
  'dashboard.read',
  'approval.request',
  'approval.read',
  'approval.decide',
  'execution.read',
  'execution.manage',
  'durable.manage',
  'agent.manage',
  'agent.execute',
  'agent.run.read',
  'workflow.read',
  'workflow.create',
  'workflow.publish',
  'workflow.execute',
  'workflow.cancel',
  'workflow.replay',
  'workflow.manage',
] as const;

export type Action = (typeof ACTIONS)[number];

export type OrganizationRole = 'owner' | 'admin' | 'member';
export type WorkspaceRole = 'admin' | 'member';

const OWNER_ACTIONS: ReadonlySet<Action> = new Set(ACTIONS);
const ADMIN_ACTIONS: ReadonlySet<Action> = new Set<Action>([
  'organization.read',
  'organization.update',
  'workspace.read',
  'workspace.create',
  'workspace.update',
  'workspace.select',
  'membership.read',
  'membership.manage',
  'audit.read',
  'crm.read',
  'crm.create',
  'crm.update',
  'work.read',
  'work.create',
  'work.update',
  'dashboard.read',
  'approval.request',
  'approval.read',
  'approval.decide',
  'execution.read',
  'execution.manage',
  'agent.manage',
  'agent.execute',
  'agent.run.read',
  'workflow.read',
  'workflow.create',
  'workflow.publish',
  'workflow.execute',
  'workflow.cancel',
  'workflow.replay',
]);
const MEMBER_ACTIONS: ReadonlySet<Action> = new Set<Action>([
  'organization.read',
  'workspace.read',
  'workspace.select',
  'membership.read',
  'crm.read',
  'crm.create',
  'crm.update',
  'work.read',
  'work.create',
  'work.update',
  'dashboard.read',
  'approval.request',
  'approval.read',
  'execution.read',
  'agent.run.read',
  'workflow.read',
  'workflow.execute',
  'workflow.cancel',
]);

export interface DenyRule {
  action: string;
  workspace_id: string | null;
  user_id: string | null;
  reason_code: string;
}

export interface Evaluation {
  allowed: boolean;
  reason: string;
  matchedDeny?: DenyRule;
}

/**
 * Layered evaluation: role grant, then explicit deny.
 * Deny always wins. Reason text stays in protected audit records, never in responses.
 */
export function evaluate(
  organizationRole: OrganizationRole,
  workspaceRole: WorkspaceRole | undefined,
  userId: string,
  action: Action,
  denies: DenyRule[],
  workspaceId?: string,
): Evaluation {
  const grants =
    organizationRole === 'owner'
      ? OWNER_ACTIONS
      : organizationRole === 'admin'
        ? ADMIN_ACTIONS
        : MEMBER_ACTIONS;
  const workspaceGrants =
    workspaceRole === 'admin'
      ? new Set<Action>([
          'workspace.read',
          'workspace.update',
          'workspace.select',
          'membership.read',
        ])
      : workspaceRole === 'member'
        ? new Set<Action>(['workspace.read', 'workspace.select'])
        : undefined;

  const granted =
    grants.has(action) ||
    (workspaceGrants?.has(action) &&
      (action.startsWith('workspace.') || action === 'membership.read'));
  if (!granted) {
    return { allowed: false, reason: 'no_grant' };
  }

  const matchedDeny = denies.find(
    (rule) =>
      rule.action === action &&
      (rule.user_id === null || rule.user_id === userId) &&
      (rule.workspace_id === null || rule.workspace_id === (workspaceId ?? '')),
  );
  if (matchedDeny) {
    return { allowed: false, reason: 'explicit_deny', matchedDeny };
  }
  return { allowed: true, reason: 'granted' };
}
