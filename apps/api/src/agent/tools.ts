import { z } from 'zod';
import type { Action } from '../authorization/policy.js';

export type RiskTier = 'read_only' | 'low_risk_write' | 'approval_required' | 'restricted';

export interface ToolDeclaration {
  readonly key: string;
  readonly version: string;
  readonly description: string;
  readonly inputSchema: z.ZodTypeAny;
  readonly outputSchema: z.ZodTypeAny;
  readonly requiredAction: Action;
  readonly riskTier: RiskTier;
  readonly approvalRequired: boolean;
  readonly handlerKey: string;
  readonly idempotent: boolean;
}

const RISK_TIERS: readonly RiskTier[] = [
  'read_only',
  'low_risk_write',
  'approval_required',
  'restricted',
];

const recordRef = z.object({
  id: z.string().uuid(),
  name: z.string(),
  type: z.string(),
});

const taskRef = z.object({
  id: z.string().uuid(),
  title: z.string(),
  status: z.enum(['open', 'completed']),
});

/**
 * Reject incomplete declarations. All tools are ATLAS-owned; no provider-owned
 * or generic execution capability can be registered here.
 */
export function validateToolDeclaration(declaration: ToolDeclaration): void {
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
      `Invalid tool declaration for ${declaration.key || '<unknown>'}: ${missing.join(', ')}`,
    );
  }
}

function declare(tool: ToolDeclaration): ToolDeclaration {
  validateToolDeclaration(tool);
  return tool;
}

export const TOOL_REGISTRY: ReadonlyMap<string, ToolDeclaration> = new Map(
  [
    declare({
      key: 'crm.record.lookup',
      version: '1.0.0',
      description: 'Find permitted CRM records by identifier or name.',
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
      key: 'work.task.list',
      version: '1.0.0',
      description: 'List permitted work tasks.',
      inputSchema: z
        .object({
          status: z.enum(['open', 'completed']).optional(),
          limit: z.number().int().min(1).max(50).optional(),
        })
        .strict(),
      outputSchema: z.array(taskRef),
      requiredAction: 'work.read',
      riskTier: 'read_only',
      approvalRequired: false,
      handlerKey: 'work.task.list',
      idempotent: true,
    }),
    declare({
      key: 'work.activity.list',
      version: '1.0.0',
      description: 'List permitted recent activities.',
      inputSchema: z
        .object({
          relatedRecordId: z.string().uuid().optional(),
          limit: z.number().int().min(1).max(50).optional(),
        })
        .strict(),
      outputSchema: z.array(
        z.object({ id: z.string().uuid(), activityType: z.string(), summary: z.string() }),
      ),
      requiredAction: 'work.read',
      riskTier: 'read_only',
      approvalRequired: false,
      handlerKey: 'work.activity.list',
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
    declare({
      key: 'work.task.create',
      version: '1.0.0',
      description: 'Create a work task within the authorised workspace.',
      inputSchema: z
        .object({
          title: z.string().trim().min(1).max(200),
          relatedRecordId: z.string().uuid().optional(),
          dueDate: z.string().date().optional(),
        })
        .strict(),
      outputSchema: z.object({ id: z.string().uuid(), title: z.string() }),
      requiredAction: 'work.create',
      riskTier: 'low_risk_write',
      approvalRequired: false,
      handlerKey: 'work.task.create',
      idempotent: true,
    }),
  ].map((tool) => [tool.key, tool] as const),
);

export function getTool(key: string): ToolDeclaration | undefined {
  return TOOL_REGISTRY.get(key);
}

export function listTools(): ToolDeclaration[] {
  return [...TOOL_REGISTRY.values()];
}

export function parseToolInput(tool: ToolDeclaration, value: unknown): Record<string, unknown> {
  const parsed = tool.inputSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(
      `Invalid input for ${tool.key}: ${parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`)
        .join('; ')}`,
    );
  }
  return parsed.data as Record<string, unknown>;
}

export function validateToolOutput(tool: ToolDeclaration, value: unknown): unknown {
  const parsed = tool.outputSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`Invalid output from ${tool.key}`);
  }
  return parsed.data;
}
