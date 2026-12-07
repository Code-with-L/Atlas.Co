import type { Queryable } from '../db/database.js';
import { enqueueOutbox, type OutboxRow } from '../d6/repository.js';

/**
 * Cross-module event publication over the approved D.6 transactional outbox.
 * This is a contract, not a second outbox: rows live in `wf_outbox` and are
 * delivered by a Consumer with the standard fenced lease.
 */
export interface PlatformScope {
  organizationId: string;
  workspaceId: string;
}

export const CRM_RECORD_EVENT_TYPES = ['crm.record.created', 'crm.record.updated'] as const;
export const INTERNAL_EVENT_PREFIX = 'workflow.internal.';

export interface PlatformEventInput {
  eventType: string;
  eventId: string;
  aggregateType: string;
  aggregateId: string;
  payload: Record<string, unknown>;
}

export async function publishPlatformEvent(
  client: Queryable,
  scope: PlatformScope,
  input: PlatformEventInput,
): Promise<OutboxRow | null> {
  return enqueueOutbox(client, scope, {
    aggregateType: input.aggregateType,
    aggregateId: input.aggregateId,
    eventType: input.eventType,
    eventId: input.eventId,
    payload: input.payload,
  });
}
