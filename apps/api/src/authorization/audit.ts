import type { Queryable } from '../db/database.js';

export interface AuditEvent {
  organizationId?: string | undefined;
  workspaceId?: string | undefined;
  actorUserId: string;
  action: string;
  resourceType: string;
  resourceId?: string | undefined;
  correlationId: string;
  decisionReference?: string | undefined;
  detail?: Record<string, unknown> | undefined;
}

/** Append-only: the runtime role has INSERT/SELECT only; no API exposes update or delete. */
export async function appendAudit(client: Queryable, event: AuditEvent): Promise<void> {
  await client.query(
    `INSERT INTO audit_event
       (organization_id, workspace_id, actor_user_id, action, resource_type,
        resource_id, correlation_id, decision_reference, detail)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)`,
    [
      event.organizationId ?? null,
      event.workspaceId ?? null,
      event.actorUserId,
      event.action,
      event.resourceType,
      event.resourceId ?? null,
      event.correlationId,
      event.decisionReference ?? null,
      JSON.stringify(event.detail ?? {}),
    ],
  );
}

export function decisionReference(correlationId: string): string {
  return `decision:${correlationId}`;
}
