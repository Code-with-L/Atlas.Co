import type { Queryable } from '../db/database.js';
import type { DenyRule, OrganizationRole, WorkspaceRole } from '../authorization/policy.js';

export interface OrganizationRow {
  id: string;
  name: string;
  slug: string;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface WorkspaceRow {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface OrganizationMembershipRow {
  organization_id: string;
  user_id: string;
  role: OrganizationRole;
  status: 'active' | 'revoked';
}

export interface WorkspaceMembershipRow {
  organization_id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  status: 'active' | 'revoked';
}

export async function insertOrganization(
  client: Queryable,
  input: { id: string; name: string; slug: string; createdBy: string },
): Promise<OrganizationRow> {
  const result = await client.query<OrganizationRow>(
    `INSERT INTO organization (id, name, slug, created_by) VALUES ($1, $2, $3, $4)
     RETURNING id, name, slug, created_by, created_at, updated_at`,
    [input.id, input.name, input.slug, input.createdBy],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Organisation insert returned no row.');
  return row;
}

export async function getOrganization(
  client: Queryable,
  organizationId: string,
): Promise<OrganizationRow | null> {
  const result = await client.query<OrganizationRow>(
    `SELECT id, name, slug, created_by, created_at, updated_at FROM organization WHERE id = $1`,
    [organizationId],
  );
  return result.rows[0] ?? null;
}

export async function listOrganizationsForUser(
  client: Queryable,
  userId: string,
): Promise<OrganizationRow[]> {
  const result = await client.query<OrganizationRow>(
    `SELECT o.id, o.name, o.slug, o.created_by, o.created_at, o.updated_at
     FROM organization o
     JOIN organization_membership m ON m.organization_id = o.id
     WHERE m.user_id = $1 AND m.status = 'active'
     ORDER BY o.name, o.id`,
    [userId],
  );
  return result.rows;
}

export async function updateOrganizationName(
  client: Queryable,
  organizationId: string,
  name: string,
): Promise<OrganizationRow | null> {
  const result = await client.query<OrganizationRow>(
    `UPDATE organization SET name = $2, updated_at = now() WHERE id = $1
     RETURNING id, name, slug, created_by, created_at, updated_at`,
    [organizationId, name],
  );
  return result.rows[0] ?? null;
}

export async function insertWorkspace(
  client: Queryable,
  input: { id: string; organizationId: string; name: string; slug: string; createdBy: string },
): Promise<WorkspaceRow> {
  const result = await client.query<WorkspaceRow>(
    `INSERT INTO workspace (id, organization_id, name, slug, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, organization_id, name, slug, created_by, created_at, updated_at`,
    [input.id, input.organizationId, input.name, input.slug, input.createdBy],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Workspace insert returned no row.');
  return row;
}

export async function getWorkspace(
  client: Queryable,
  organizationId: string,
  workspaceId: string,
): Promise<WorkspaceRow | null> {
  const result = await client.query<WorkspaceRow>(
    `SELECT id, organization_id, name, slug, created_by, created_at, updated_at
     FROM workspace WHERE organization_id = $1 AND id = $2`,
    [organizationId, workspaceId],
  );
  return result.rows[0] ?? null;
}

export async function listWorkspacesForUser(
  client: Queryable,
  organizationId: string,
  userId: string,
): Promise<WorkspaceRow[]> {
  const result = await client.query<WorkspaceRow>(
    `SELECT w.id, w.organization_id, w.name, w.slug, w.created_by, w.created_at, w.updated_at
     FROM workspace w
     JOIN workspace_membership m
       ON m.workspace_id = w.id AND m.organization_id = w.organization_id
     WHERE w.organization_id = $1 AND m.user_id = $2 AND m.status = 'active'
     ORDER BY w.name, w.id`,
    [organizationId, userId],
  );
  return result.rows;
}

export async function updateWorkspaceName(
  client: Queryable,
  organizationId: string,
  workspaceId: string,
  name: string,
): Promise<WorkspaceRow | null> {
  const result = await client.query<WorkspaceRow>(
    `UPDATE workspace SET name = $3, updated_at = now()
     WHERE organization_id = $1 AND id = $2
     RETURNING id, organization_id, name, slug, created_by, created_at, updated_at`,
    [organizationId, workspaceId, name],
  );
  return result.rows[0] ?? null;
}

export async function activeOrganizationRole(
  client: Queryable,
  organizationId: string,
  userId: string,
): Promise<OrganizationRole | null> {
  const result = await client.query<{ role: OrganizationRole }>(
    `SELECT role FROM organization_membership
     WHERE organization_id = $1 AND user_id = $2 AND status = 'active'`,
    [organizationId, userId],
  );
  return result.rows[0]?.role ?? null;
}

export async function activeWorkspaceRole(
  client: Queryable,
  organizationId: string,
  workspaceId: string,
  userId: string,
): Promise<WorkspaceRole | null> {
  const result = await client.query<{ role: WorkspaceRole }>(
    `SELECT role FROM workspace_membership
     WHERE organization_id = $1 AND workspace_id = $2 AND user_id = $3 AND status = 'active'`,
    [organizationId, workspaceId, userId],
  );
  return result.rows[0]?.role ?? null;
}

export async function insertOrganizationMembership(
  client: Queryable,
  organizationId: string,
  userId: string,
  role: OrganizationRole,
): Promise<void> {
  await client.query(
    `INSERT INTO organization_membership (organization_id, user_id, role)
     VALUES ($1, $2, $3)
     ON CONFLICT (organization_id, user_id)
     DO UPDATE SET role = EXCLUDED.role, status = 'active', updated_at = now()`,
    [organizationId, userId, role],
  );
}

export async function insertWorkspaceMembership(
  client: Queryable,
  organizationId: string,
  workspaceId: string,
  userId: string,
  role: WorkspaceRole,
): Promise<void> {
  await client.query(
    `INSERT INTO workspace_membership (organization_id, workspace_id, user_id, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (workspace_id, user_id)
     DO UPDATE SET role = EXCLUDED.role, status = 'active', updated_at = now()`,
    [organizationId, workspaceId, userId, role],
  );
}

export async function listOrganizationMembers(
  client: Queryable,
  organizationId: string,
): Promise<OrganizationMembershipRow[]> {
  const result = await client.query<OrganizationMembershipRow>(
    `SELECT organization_id, user_id, role, status FROM organization_membership
     WHERE organization_id = $1
       AND user_id NOT IN (SELECT id FROM atlas_user WHERE issuer = 'atlas-agent')
     ORDER BY user_id`,
    [organizationId],
  );
  return result.rows;
}

export async function listWorkspaceMembers(
  client: Queryable,
  organizationId: string,
  workspaceId: string,
): Promise<WorkspaceMembershipRow[]> {
  const result = await client.query<WorkspaceMembershipRow>(
    `SELECT organization_id, workspace_id, user_id, role, status FROM workspace_membership
     WHERE organization_id = $1 AND workspace_id = $2
       AND user_id NOT IN (SELECT id FROM atlas_user WHERE issuer = 'atlas-agent')
     ORDER BY user_id`,
    [organizationId, workspaceId],
  );
  return result.rows;
}

export interface LockedOwnerRow {
  user_id: string;
  role: 'owner';
  status: 'active';
}

/**
 * Locks all active owner rows in a deterministic order. PostgreSQL forbids
 * FOR UPDATE with aggregation, so the invariant is checked from these locked
 * rows rather than from an aggregate computed before the locks are held.
 */
export async function lockActiveOwners(
  client: Queryable,
  organizationId: string,
): Promise<LockedOwnerRow[]> {
  const result = await client.query<LockedOwnerRow>(
    `SELECT user_id, role, status FROM organization_membership
     WHERE organization_id = $1 AND role = 'owner' AND status = 'active'
     ORDER BY user_id
     FOR UPDATE`,
    [organizationId],
  );
  return result.rows;
}

export async function changeOrganizationMembership(
  client: Queryable,
  organizationId: string,
  userId: string,
  change: { role?: OrganizationRole | undefined; status?: 'active' | 'revoked' | undefined },
): Promise<OrganizationMembershipRow | null> {
  const result = await client.query<OrganizationMembershipRow>(
    `UPDATE organization_membership
     SET role = COALESCE($3, role), status = COALESCE($4, status), updated_at = now()
     WHERE organization_id = $1 AND user_id = $2
     RETURNING organization_id, user_id, role, status`,
    [organizationId, userId, change.role ?? null, change.status ?? null],
  );
  return result.rows[0] ?? null;
}

export async function listDenies(client: Queryable, organizationId: string): Promise<DenyRule[]> {
  const result = await client.query<DenyRule>(
    `SELECT action, workspace_id, user_id, reason_code FROM permission_deny
     WHERE organization_id = $1`,
    [organizationId],
  );
  return result.rows;
}

export async function insertDeny(
  client: Queryable,
  input: {
    organizationId: string;
    workspaceId: string | null;
    userId: string | null;
    action: string;
    reasonCode: string;
    createdBy: string;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO permission_deny
       (organization_id, workspace_id, user_id, action, reason_code, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      input.organizationId,
      input.workspaceId,
      input.userId,
      input.action,
      input.reasonCode,
      input.createdBy,
    ],
  );
}

export async function listAuditEvents(
  client: Queryable,
  organizationId: string,
  limit: number,
): Promise<Array<Record<string, unknown>>> {
  const result = await client.query(
    `SELECT id, organization_id, workspace_id, actor_user_id, action, resource_type,
            resource_id, correlation_id, decision_reference, detail, created_at
     FROM audit_event WHERE organization_id = $1 ORDER BY created_at DESC, id DESC LIMIT $2`,
    [organizationId, limit],
  );
  return result.rows;
}
