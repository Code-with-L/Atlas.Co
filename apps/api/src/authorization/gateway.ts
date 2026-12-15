import { decisionReference, appendAudit } from './audit.js';
import { evaluate, type Action, type Evaluation } from './policy.js';
import type { Database, ExecutionContext } from '../db/database.js';
import { isUuid } from '../db/database.js';
import { WORKER_PRINCIPAL_ID, type Principal } from '../identity/principal.js';
import { forbidden, unauthorized } from '../http/errors.js';
import {
  activeOrganizationRole,
  activeWorkspaceRole,
  getWorkspace,
  listDenies,
} from '../tenancy/repository.js';

const WORKSPACE_SPECIFIC_ACTIONS: ReadonlySet<Action> = new Set<Action>([
  'workspace.update',
  'workspace.select',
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
]);

const WORKER_ACTIONS: ReadonlySet<Action> = new Set<Action>([
  'execution.manage',
  'durable.manage',
  'workflow.manage',
]);

export interface Scope {
  organizationId?: string;
  workspaceId?: string;
}

export interface ScopedDecision {
  reference: string;
  principalId: string;
  tenantId?: string | undefined;
  workspaceId?: string | undefined;
  action: Action;
  resource: string;
  correlationId: string;
  expiresAt: Date;
}

function contextOf(principal: Principal, correlationId: string): ExecutionContext {
  return { actorId: principal.userId, correlationId };
}

/**
 * Single trust boundary. It resolves the authenticated principal and requested
 * scope, evaluates layered policy with explicit deny, returns a scoped decision
 * and records denial evidence. It depends only on identity/tenancy/policy/audit,
 * never on business modules, so no circular dependency is introduced.
 */
export class TrustGateway {
  constructor(private readonly database: Database) {}

  /** Client headers only select a scope; membership is verified here, never on trust. */
  async resolveScope(
    principal: Principal,
    organizationHeader: string | undefined,
    workspaceHeader: string | undefined,
    correlationId: string,
  ): Promise<Scope> {
    if (!organizationHeader) return {};
    if (!isUuid(organizationHeader)) throw forbidden(correlationId);

    const organizationId = organizationHeader;
    const organizationRole = await this.database.withTenant(
      organizationId,
      contextOf(principal, correlationId),
      (client) => activeOrganizationRole(client, organizationId, principal.userId),
    );
    if (!organizationRole) throw forbidden(correlationId);

    if (!workspaceHeader) return { organizationId };
    if (!isUuid(workspaceHeader)) throw forbidden(correlationId);

    const workspaceId = workspaceHeader;
    const membership = await this.database.withTenant(
      organizationId,
      contextOf(principal, correlationId),
      async (client) => {
        const workspace = await getWorkspace(client, organizationId, workspaceId);
        if (!workspace) return null;
        return activeWorkspaceRole(client, organizationId, workspaceId, principal.userId);
      },
    );
    if (!membership) throw forbidden(correlationId);
    return { organizationId, workspaceId };
  }

  private assertScope(scope: Scope, action: Action, correlationId: string): void {
    if (!scope.organizationId) throw forbidden(correlationId);
    if (!isUuid(scope.organizationId)) throw forbidden(correlationId);
    // Only actions on a specific workspace require workspace context.
    // workspace.create and workspace.read (list) are organisation-level actions.
    if (WORKSPACE_SPECIFIC_ACTIONS.has(action) && !scope.workspaceId) {
      throw forbidden(correlationId);
    }
    if (scope.workspaceId && !isUuid(scope.workspaceId)) throw forbidden(correlationId);
  }

  private async evaluateAccess(
    principal: Principal,
    scope: Scope,
    action: Action,
    correlationId: string,
  ): Promise<Evaluation> {
    return this.database.withTenant(
      scope.organizationId as string,
      { ...contextOf(principal, correlationId), workspaceId: scope.workspaceId },
      async (client) => {
        const organizationRole = await activeOrganizationRole(
          client,
          scope.organizationId as string,
          principal.userId,
        );
        if (!organizationRole) return { allowed: false, reason: 'not_a_member' };
        const workspaceRole = scope.workspaceId
          ? await activeWorkspaceRole(
              client,
              scope.organizationId as string,
              scope.workspaceId,
              principal.userId,
            )
          : undefined;
        if (scope.workspaceId && !workspaceRole) return { allowed: false, reason: 'no_workspace' };
        const denies = await listDenies(client, scope.organizationId as string);
        return evaluate(
          organizationRole,
          workspaceRole ?? undefined,
          principal.userId,
          action,
          denies,
          scope.workspaceId,
        );
      },
    );
  }

  /** Read-only capability check for shell navigation; uses the same policy and explicit deny. */
  async can(
    principal: Principal,
    scope: Scope,
    action: Action,
    correlationId: string,
  ): Promise<boolean> {
    if (!principal || !scope.organizationId || !isUuid(scope.organizationId)) return false;
    try {
      // Navigation is an organisation-level visibility check. Explicit deny and
      // role grants still apply; a missing workspace ID does not hide the area.
      const evaluation = await this.evaluateAccess(principal, scope, action, correlationId);
      return evaluation.allowed;
    } catch {
      return false;
    }
  }

  /** Explicit, restricted service identity for workers. Browser clients cannot supply it. */
  async authorizeSystem(
    serviceId: string,
    action: Action,
    scope: Scope,
    correlationId: string,
  ): Promise<ScopedDecision> {
    if (serviceId !== WORKER_PRINCIPAL_ID || !WORKER_ACTIONS.has(action)) {
      throw forbidden(correlationId);
    }
    if (!scope.organizationId || !isUuid(scope.organizationId)) throw forbidden(correlationId);
    if (scope.workspaceId && !isUuid(scope.workspaceId)) throw forbidden(correlationId);
    const reference = decisionReference(correlationId);
    const evaluation = await this.database.withTenant(
      scope.organizationId,
      { actorId: serviceId, correlationId, workspaceId: scope.workspaceId },
      async (client) => {
        const denies = await listDenies(client, scope.organizationId as string);
        return evaluate('owner', undefined, serviceId, action, denies, scope.workspaceId);
      },
    );
    if (!evaluation.allowed) {
      await this.database.withSystem(serviceId, correlationId, (client) =>
        appendAudit(client, {
          organizationId: scope.organizationId,
          workspaceId: scope.workspaceId,
          actorUserId: serviceId,
          action,
          resourceType: 'service_decision',
          correlationId,
          decisionReference: reference,
          detail: { outcome: 'denied', reason: evaluation.reason },
        }),
      );
      throw forbidden(reference);
    }
    return {
      reference,
      principalId: serviceId,
      tenantId: scope.organizationId,
      workspaceId: scope.workspaceId,
      action,
      resource: 'worker',
      correlationId,
      expiresAt: new Date(Date.now() + 60_000),
    };
  }

  async authorize(
    principal: Principal,
    scope: Scope,
    action: Action,
    resource: string,
    correlationId: string,
  ): Promise<ScopedDecision> {
    if (!principal) throw unauthorized(correlationId);
    const reference = decisionReference(correlationId);

    // Authenticated principals may create their first organisation and list
    // their own organisations before a tenant is selected. The list query is
    // membership-scoped, so no tenant context is required or trusted.
    if (
      action === 'organization.create' ||
      (action === 'organization.read' && !scope.organizationId)
    ) {
      return {
        reference,
        principalId: principal.userId,
        action,
        resource,
        correlationId,
        expiresAt: new Date(Date.now() + 60_000),
      };
    }

    this.assertScope(scope, action, correlationId);
    const evaluation = await this.evaluateAccess(principal, scope, action, correlationId);

    if (!evaluation.allowed) {
      // Detailed reasoning is written to protected audit evidence, not the response.
      await this.database.withSystem(principal.userId, correlationId, (client) =>
        appendAudit(client, {
          organizationId: scope.organizationId,
          workspaceId: scope.workspaceId,
          actorUserId: principal.userId,
          action,
          resourceType: resource,
          correlationId,
          decisionReference: reference,
          detail: {
            outcome: 'denied',
            reason: evaluation.reason,
            reasonCode: evaluation.matchedDeny?.reason_code ?? null,
          },
        }),
      );
      throw forbidden(reference);
    }

    return {
      reference,
      principalId: principal.userId,
      tenantId: scope.organizationId,
      workspaceId: scope.workspaceId,
      action,
      resource,
      correlationId,
      expiresAt: new Date(Date.now() + 60_000),
    };
  }
}
