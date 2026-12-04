import { randomUUID } from 'node:crypto';
import { appendAudit } from '../authorization/audit.js';
import type { Scope, TrustGateway } from '../authorization/gateway.js';
import type { Database } from '../db/database.js';
import type { Principal } from '../identity/principal.js';
import { conflict, notFound } from '../http/errors.js';
import {
  changeOrganizationMembership,
  lockActiveOwners,
  getOrganization,
  getWorkspace,
  insertDeny,
  insertOrganization,
  insertOrganizationMembership,
  insertWorkspace,
  insertWorkspaceMembership,
  listAuditEvents,
  listOrganizationMembers,
  listOrganizationsForUser,
  listWorkspaceMembers,
  listWorkspacesForUser,
  updateOrganizationName,
  updateWorkspaceName,
  type OrganizationRow,
  type WorkspaceRow,
} from '../tenancy/repository.js';

export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63);
  return slug.length >= 2 ? slug : `org-${randomUUID().slice(0, 8)}`;
}

function requireScope(scope: Scope): string {
  if (!scope.organizationId) throw notFound();
  return scope.organizationId;
}

export class OrganizationService {
  constructor(
    private readonly database: Database,
    private readonly gateway: TrustGateway,
  ) {}

  async create(
    principal: Principal,
    input: { name: string; slug?: string | undefined },
    correlationId: string,
  ): Promise<{ organization: OrganizationRow; workspace: WorkspaceRow }> {
    await this.gateway.authorize(
      principal,
      {},
      'organization.create',
      'organization',
      correlationId,
    );
    const organizationId = randomUUID();
    const workspaceId = randomUUID();
    const slug = input.slug ? slugify(input.slug) : slugify(input.name);

    return this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId },
      async (client) => {
        const organization = await insertOrganization(client, {
          id: organizationId,
          name: input.name,
          slug,
          createdBy: principal.userId,
        });
        await insertOrganizationMembership(client, organizationId, principal.userId, 'owner');
        const workspace = await insertWorkspace(client, {
          id: workspaceId,
          organizationId,
          name: 'Main',
          slug: `${slug}-main`.slice(0, 63),
          createdBy: principal.userId,
        });
        await insertWorkspaceMembership(
          client,
          organizationId,
          workspaceId,
          principal.userId,
          'admin',
        );
        for (const action of ['organization.create', 'membership.grant', 'workspace.create']) {
          await appendAudit(client, {
            organizationId,
            workspaceId: action === 'workspace.create' ? workspaceId : undefined,
            actorUserId: principal.userId,
            action,
            resourceType: action === 'workspace.create' ? 'workspace' : 'organization',
            resourceId: action === 'workspace.create' ? workspaceId : organizationId,
            correlationId,
            detail: { outcome: 'created' },
          });
        }
        return { organization, workspace };
      },
    );
  }

  async list(principal: Principal, correlationId: string): Promise<OrganizationRow[]> {
    await this.gateway.authorize(principal, {}, 'organization.read', 'organization', correlationId);
    return this.database.withActor({ actorId: principal.userId, correlationId }, (client) =>
      listOrganizationsForUser(client, principal.userId),
    );
  }

  async get(principal: Principal, scope: Scope, correlationId: string): Promise<OrganizationRow> {
    const organizationId = requireScope(scope);
    await this.gateway.authorize(
      principal,
      scope,
      'organization.read',
      'organization',
      correlationId,
    );
    const organization = await this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId },
      (client) => getOrganization(client, organizationId),
    );
    if (!organization) throw notFound();
    return organization;
  }

  async update(
    principal: Principal,
    scope: Scope,
    name: string,
    correlationId: string,
  ): Promise<OrganizationRow> {
    const organizationId = requireScope(scope);
    const decision = await this.gateway.authorize(
      principal,
      scope,
      'organization.update',
      'organization',
      correlationId,
    );
    const organization = await this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId },
      async (client) => {
        const updated = await updateOrganizationName(client, organizationId, name);
        if (!updated) throw notFound();
        await appendAudit(client, {
          organizationId,
          actorUserId: principal.userId,
          action: 'organization.update',
          resourceType: 'organization',
          resourceId: organizationId,
          correlationId,
          decisionReference: decision.reference,
          detail: { outcome: 'updated' },
        });
        return updated;
      },
    );
    return organization;
  }
}

export class WorkspaceService {
  constructor(
    private readonly database: Database,
    private readonly gateway: TrustGateway,
  ) {}

  async create(
    principal: Principal,
    scope: Scope,
    input: { name: string; slug?: string | undefined },
    correlationId: string,
  ): Promise<WorkspaceRow> {
    const organizationId = requireScope(scope);
    const decision = await this.gateway.authorize(
      principal,
      { organizationId },
      'workspace.create',
      'workspace',
      correlationId,
    );
    return this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId },
      async (client) => {
        const workspace = await insertWorkspace(client, {
          id: randomUUID(),
          organizationId,
          name: input.name,
          slug: input.slug ? slugify(input.slug) : slugify(input.name),
          createdBy: principal.userId,
        });
        await insertWorkspaceMembership(
          client,
          organizationId,
          workspace.id,
          principal.userId,
          'admin',
        );
        await appendAudit(client, {
          organizationId,
          workspaceId: workspace.id,
          actorUserId: principal.userId,
          action: 'workspace.create',
          resourceType: 'workspace',
          resourceId: workspace.id,
          correlationId,
          decisionReference: decision.reference,
          detail: { outcome: 'created' },
        });
        return workspace;
      },
    );
  }

  async list(principal: Principal, scope: Scope, correlationId: string): Promise<WorkspaceRow[]> {
    const organizationId = requireScope(scope);
    await this.gateway.authorize(
      principal,
      { organizationId },
      'workspace.read',
      'workspace',
      correlationId,
    );
    return this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId },
      (client) => listWorkspacesForUser(client, organizationId, principal.userId),
    );
  }

  async get(
    principal: Principal,
    scope: Scope,
    workspaceId: string,
    correlationId: string,
  ): Promise<WorkspaceRow> {
    const organizationId = requireScope(scope);
    await this.gateway.authorize(
      principal,
      { organizationId, workspaceId },
      'workspace.read',
      'workspace',
      correlationId,
    );
    const workspace = await this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId, workspaceId },
      (client) => getWorkspace(client, organizationId, workspaceId),
    );
    if (!workspace) throw notFound();
    return workspace;
  }

  async update(
    principal: Principal,
    scope: Scope,
    workspaceId: string,
    name: string,
    correlationId: string,
  ): Promise<WorkspaceRow> {
    const organizationId = requireScope(scope);
    const decision = await this.gateway.authorize(
      principal,
      { organizationId, workspaceId },
      'workspace.update',
      'workspace',
      correlationId,
    );
    const workspace = await this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId, workspaceId },
      async (client) => {
        const updated = await updateWorkspaceName(client, organizationId, workspaceId, name);
        if (!updated) throw notFound();
        await appendAudit(client, {
          organizationId,
          workspaceId,
          actorUserId: principal.userId,
          action: 'workspace.update',
          resourceType: 'workspace',
          resourceId: workspaceId,
          correlationId,
          decisionReference: decision.reference,
          detail: { outcome: 'updated' },
        });
        return updated;
      },
    );
    return workspace;
  }
}

export class MembershipService {
  constructor(
    private readonly database: Database,
    private readonly gateway: TrustGateway,
  ) {}

  async listOrganization(
    principal: Principal,
    scope: Scope,
    correlationId: string,
  ): Promise<Awaited<ReturnType<typeof listOrganizationMembers>>> {
    const organizationId = requireScope(scope);
    await this.gateway.authorize(principal, scope, 'membership.read', 'membership', correlationId);
    return this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId },
      (client) => listOrganizationMembers(client, organizationId),
    );
  }

  async listWorkspace(
    principal: Principal,
    scope: Scope,
    correlationId: string,
  ): Promise<Awaited<ReturnType<typeof listWorkspaceMembers>>> {
    const organizationId = requireScope(scope);
    const workspaceId = scope.workspaceId;
    if (!workspaceId) throw notFound();
    await this.gateway.authorize(
      principal,
      { organizationId, workspaceId },
      'membership.read',
      'membership',
      correlationId,
    );
    return this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId, workspaceId },
      (client) => listWorkspaceMembers(client, organizationId, workspaceId),
    );
  }

  /** Role/status change with a locked last-owner invariant check. */
  async change(
    principal: Principal,
    scope: Scope,
    targetUserId: string,
    change: {
      role?: 'owner' | 'admin' | 'member' | undefined;
      status?: 'active' | 'revoked' | undefined;
    },
    correlationId: string,
  ): Promise<{ organizationId: string; userId: string; role: string; status: string }> {
    const organizationId = requireScope(scope);
    const decision = await this.gateway.authorize(
      principal,
      scope,
      'membership.manage',
      'membership',
      correlationId,
    );
    return this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId },
      async (client) => {
        // All active owner rows are locked before the invariant is checked.
        // A target that is an active owner is therefore part of this snapshot.
        const lockedOwners = await lockActiveOwners(client, organizationId);
        const targetIsLockedOwner = lockedOwners.some((owner) => owner.user_id === targetUserId);
        const demotingOwner =
          targetIsLockedOwner &&
          (change.status === 'revoked' || Boolean(change.role && change.role !== 'owner'));
        if (demotingOwner && lockedOwners.length <= 1) {
          throw conflict('The last organisation owner cannot be demoted or removed.');
        }
        const updated = await changeOrganizationMembership(
          client,
          organizationId,
          targetUserId,
          change,
        );
        if (!updated) throw notFound();
        if (change.status === 'revoked') {
          await client.query(
            `UPDATE workspace_membership SET status = 'revoked', updated_at = now()
           WHERE organization_id = $1 AND user_id = $2`,
            [organizationId, targetUserId],
          );
        }
        await appendAudit(client, {
          organizationId,
          actorUserId: principal.userId,
          action: 'membership.change',
          resourceType: 'membership',
          resourceId: targetUserId,
          correlationId,
          decisionReference: decision.reference,
          detail: { outcome: 'changed', role: change.role ?? null, status: change.status ?? null },
        });
        return {
          organizationId: updated.organization_id,
          userId: updated.user_id,
          role: updated.role,
          status: updated.status,
        };
      },
    );
  }

  async addDeny(
    principal: Principal,
    scope: Scope,
    input: {
      action: string;
      workspaceId?: string | undefined;
      userId?: string | undefined;
      reasonCode: string;
    },
    correlationId: string,
  ): Promise<void> {
    const organizationId = requireScope(scope);
    const decision = await this.gateway.authorize(
      principal,
      scope,
      'policy.manage',
      'policy',
      correlationId,
    );
    await this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId },
      async (client) => {
        await insertDeny(client, {
          organizationId,
          workspaceId: input.workspaceId ?? null,
          userId: input.userId ?? null,
          action: input.action,
          reasonCode: input.reasonCode,
          createdBy: principal.userId,
        });
        await appendAudit(client, {
          organizationId,
          workspaceId: input.workspaceId,
          actorUserId: principal.userId,
          action: 'policy.deny_created',
          resourceType: 'policy',
          resourceId: input.action,
          correlationId,
          decisionReference: decision.reference,
          detail: { reasonCode: input.reasonCode },
        });
      },
    );
  }
}

export class AuditService {
  constructor(
    private readonly database: Database,
    private readonly gateway: TrustGateway,
  ) {}

  async list(principal: Principal, scope: Scope, correlationId: string, limit = 50) {
    const organizationId = requireScope(scope);
    await this.gateway.authorize(principal, scope, 'audit.read', 'audit_event', correlationId);
    return this.database.withTenant(
      organizationId,
      { actorId: principal.userId, correlationId },
      (client) => listAuditEvents(client, organizationId, limit),
    );
  }
}
