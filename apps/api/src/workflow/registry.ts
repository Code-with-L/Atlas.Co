import { z } from 'zod';
import type { Action } from '../authorization/policy.js';

export type WorkflowRiskTier = 'read_only' | 'low_risk_write' | 'approval_required' | 'restricted';

export interface WorkflowActionDeclaration {
  readonly key: string;
  readonly version: string;
  readonly description: string;
  readonly inputSchema: z.ZodTypeAny;
  readonly outputSchema: z.ZodTypeAny;
  readonly requiredAction: Action;
  readonly riskTier: WorkflowRiskTier;
  readonly approvalRequired: boolean;
  readonly handlerKey: string;
  readonly idempotent: boolean;
}

const RISK_TIERS: readonly WorkflowRiskTier[] = [
  'read_only',
  'low_risk_write',
  'approval_required',
  'restricted',
];

/** Reject incomplete action declarations; every field is mandatory (AR-052). */
export function validateActionDeclaration(declaration: WorkflowActionDeclaration): void {
  const missing: string[] = [];
  if (!declaration.key || !/^[a-z0-9._-]+$/.test(declaration.key)) missing.push('key');
  if (!declaration.version) missing.push('version');
  if (!declaration.description) missing.push('description');
  if (!declaration.inputSchema) missing.push('inputSchema');
  if (!declaration.outputSchema) missing.push('outputSchema');
  if (!declaration.requiredAction) missing.push('requiredAction');
  if (!RISK_TIERS.includes(declaration.riskTier)) missing.push('riskTier');
  if (typeof declaration.approvalRequired !== 'boolean') missing.push('approvalRequired');
  if (!declaration.handlerKey) missing.push('handlerKey');
  if (typeof declaration.idempotent !== 'boolean') missing.push('idempotent');
  if (missing.length) {
    throw new Error(
      `Invalid workflow action declaration for ${declaration.key || '<unknown>'}: ${missing.join(', ')}`,
    );
  }
}

function declare(action: WorkflowActionDeclaration): WorkflowActionDeclaration {
  validateActionDeclaration(action);
  return action;
}

const recordRef = z.object({ id: z.string().uuid(), name: z.string(), type: z.string() });

/**
 * ATLAS-owned workflow actions. Handlers resolve to the existing CRM and Work
 * services; there is no SQL, HTTP, shell, code or filesystem action.
 */
export const WORKFLOW_ACTIONS: ReadonlyMap<string, WorkflowActionDeclaration> = new Map(
  [
    declare({
      key: 'crm.record.lookup',
      version: '1.0.0',
      description: 'Find permitted CRM records by identifier or search text.',
      inputSchema: z
        .object({
          recordId: z.string().uuid().optional(),
          search: z.string().trim().min(1).max(120).optional(),
          limit: z.number().int().min(1).max(50).optional(),
        })
        .strict(),
      outputSchema: z.array(recordRef),
      requiredAction: 'crm.read',
      riskTier: 'read_only',
      approvalRequired: false,
      handlerKey: 'crm.record.lookup',
      idempotent: true,
    }),
    declare({
      key: 'work.task.create',
      version: '1.0.0',
      description: 'Create a work task in the authorised workspace.',
      inputSchema: z
        .object({
          title: z.string().trim().min(1).max(200),
          description: z.string().trim().max(2000).optional(),
          relatedRecordId: z.string().uuid().optional(),
          dueDate: z.string().date().optional(),
        })
        .strict(),
      outputSchema: z.object({ id: z.string().uuid(), title: z.string().min(1) }),
      requiredAction: 'work.create',
      riskTier: 'low_risk_write',
      approvalRequired: false,
      handlerKey: 'work.task.create',
      idempotent: true,
    }),
    declare({
      key: 'work.activity.record',
      version: '1.0.0',
      description: 'Record an activity against a permitted record.',
      inputSchema: z
        .object({
          activityType: z.enum(['note', 'call', 'meeting', 'email_logged']),
          summary: z.string().trim().min(1).max(500),
          relatedRecordId: z.string().uuid().optional(),
        })
        .strict(),
      outputSchema: z.object({ id: z.string().uuid(), activityType: z.string() }),
      requiredAction: 'work.create',
      riskTier: 'low_risk_write',
      approvalRequired: false,
      handlerKey: 'work.activity.record',
      idempotent: true,
    }),
    declare({
      key: 'crm.record.update',
      version: '1.0.0',
      description: 'Update permitted CRM record fields after exact-operation approval.',
      inputSchema: z
        .object({
          recordId: z.string().uuid(),
          patch: z
            .object({
              name: z.string().trim().min(1).max(200).optional(),
              company: z.string().trim().max(200).optional(),
              stage: z.string().trim().min(1).max(80).optional(),
            })
            .strict(),
        })
        .strict(),
      outputSchema: z.object({ id: z.string().uuid(), updated: z.boolean() }),
      requiredAction: 'crm.update',
      riskTier: 'approval_required',
      approvalRequired: true,
      handlerKey: 'crm.record.update',
      idempotent: true,
    }),
  ].map((action) => [action.key, action] as const),
);

export function getWorkflowAction(key: string): WorkflowActionDeclaration | undefined {
  return WORKFLOW_ACTIONS.get(key);
}

export function listWorkflowActions(): WorkflowActionDeclaration[] {
  return [...WORKFLOW_ACTIONS.values()];
}

export function parseActionInput(
  action: WorkflowActionDeclaration,
  value: unknown,
): Record<string, unknown> {
  const parsed = action.inputSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(
      `Invalid input for ${action.key}: ${parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`)
        .join('; ')}`,
    );
  }
  return parsed.data as Record<string, unknown>;
}

export function validateActionOutput(action: WorkflowActionDeclaration, value: unknown): unknown {
  const parsed = action.outputSchema.safeParse(value);
  if (!parsed.success) throw new Error(`Invalid output from ${action.key}`);
  return parsed.data;
}

// ---------------------------------------------------------------------------
// Conditions: a small typed predicate language, never free-form code.
// ---------------------------------------------------------------------------

export const conditionSchema = z
  .object({
    field: z.string().trim().min(1).max(120),
    operator: z.enum(['equals', 'not_equals', 'in', 'greater_than', 'less_than', 'exists']),
    value: z
      .union([z.string(), z.number(), z.boolean(), z.array(z.union([z.string(), z.number()]))])
      .optional(),
  })
  .strict();

export type WorkflowCondition = z.infer<typeof conditionSchema>;

export function evaluateCondition(condition: WorkflowCondition, resolved: unknown): boolean {
  switch (condition.operator) {
    case 'exists':
      return resolved !== undefined && resolved !== null;
    case 'equals':
      return resolved === condition.value;
    case 'not_equals':
      return resolved !== condition.value;
    case 'in':
      return Array.isArray(condition.value) && (condition.value as unknown[]).includes(resolved);
    case 'greater_than':
      return (
        typeof resolved === 'number' &&
        typeof condition.value === 'number' &&
        resolved > condition.value
      );
    case 'less_than':
      return (
        typeof resolved === 'number' &&
        typeof condition.value === 'number' &&
        resolved < condition.value
      );
    default:
      return false;
  }
}
