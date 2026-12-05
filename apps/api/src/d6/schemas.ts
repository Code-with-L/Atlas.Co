import { z } from 'zod';

const uuid = z.string().uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
const isoDate = z.string().datetime();

/**
 * Operation intent accepted from clients. Principal, tenant, workspace,
 * authorization decision reference and expiry are server-owned and are
 * rejected by `.strict()` if a client attempts to supply them.
 */
export const operationIntentSchema = z
  .object({
    operationType: text(120),
    parameters: z.record(z.string(), z.unknown()),
    resourceType: text(120),
    resourceId: uuid,
    resourceVersion: text(120),
    agentId: uuid.optional(),
    agentVersion: text(80).optional(),
    toolId: uuid.optional(),
    toolVersion: text(80).optional(),
  })
  .strict();

export const approvalCreateSchema = z
  .object({
    operation: operationIntentSchema,
    idempotencyKey: text(200),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export const approvalDecisionSchema = z
  .object({
    decision: z.enum(['approved', 'rejected']),
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .strict();

export const approvalConsumeSchema = z
  .object({
    operation: operationIntentSchema,
    executionId: uuid.optional(),
  })
  .strict();

export const executionCreateSchema = z
  .object({
    operation: operationIntentSchema,
    idempotencyKey: text(200),
    approvalId: uuid.optional(),
  })
  .strict();

export const executionTransitionSchema = z
  .object({
    toStatus: z.enum([
      'awaiting_approval',
      'approved',
      'queued',
      'running',
      'completed',
      'failed',
      'cancelled',
      'cancel_requested',
      'unknown',
      'dead_letter',
    ]),
    leaseToken: uuid.optional(),
    reason: z.string().trim().max(500).optional(),
    failureClass: z.enum(['transient', 'permanent']).optional(),
    outcome: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export const outboxEnqueueSchema = z
  .object({
    aggregateType: text(120),
    aggregateId: uuid,
    eventType: text(120),
    eventId: text(200),
    payload: z.record(z.string(), z.unknown()),
    availableAt: isoDate.optional(),
  })
  .strict();

export const inboxReceiveSchema = z
  .object({
    eventId: text(200),
    consumer: text(120),
    executionId: uuid.optional(),
    payload: z.record(z.string(), z.unknown()),
  })
  .strict();

export const reconciliationResolveSchema = z
  .object({
    resolution: z.enum(['reconciled', 'needs_review']),
    externalKey: text(200).optional(),
    detail: z.record(z.string(), z.unknown()).default({}),
  })
  .strict();
