import { z } from 'zod';

const text = (max: number) => z.string().trim().min(1).max(max);
const uuid = z.string().uuid();

export const workflowStepInputSchema = z
  .object({
    stepKey: text(80),
    stepType: z.enum(['action', 'condition', 'approval', 'stop']),
    actionKey: text(120).optional(),
    config: z.record(z.string(), z.unknown()).optional(),
    condition: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export const workflowDraftSchema = z
  .object({
    triggerType: z.enum(['manual', 'record_event', 'schedule', 'internal_event']),
    triggerConfig: z.record(z.string(), z.unknown()).optional(),
    steps: z.array(workflowStepInputSchema).min(1).max(25),
  })
  .strict();

export const workflowCreateSchema = z
  .object({
    name: text(120),
    description: z.string().trim().max(500).optional(),
    draft: workflowDraftSchema,
  })
  .strict();

export const workflowUpdateSchema = z
  .object({
    name: text(120).optional(),
    description: z.string().trim().max(500).optional(),
  })
  .strict();

export const workflowRunSchema = z
  .object({
    parameters: z.record(z.string(), z.unknown()).optional(),
    idempotencyKey: text(200),
  })
  .strict();

export const workflowReplaySchema = z
  .object({
    idempotencyKey: text(200),
    reason: text(500),
  })
  .strict();

export const workflowReconcileSchema = z
  .object({
    resolution: z.enum(['confirmed', 'not_performed']),
    externalKey: text(200).optional(),
    detail: z.record(z.string(), z.unknown()).default({}),
  })
  .strict();

export const workflowCancelSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export { uuid };
