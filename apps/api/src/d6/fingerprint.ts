import { createHash } from 'node:crypto';

/** Bumped when the canonical representation changes so old fingerprints cannot be replayed. */
export const OPERATION_SCHEMA_VERSION = 'd6.2' as const;

/**
 * Caller-owned operation intent. Trust context (principal, tenant, workspace,
 * decision reference and expiry) is deliberately absent and can never be
 * supplied by a client.
 */
export interface OperationIntent {
  operationType: string;
  parameters: Record<string, unknown>;
  resourceType: string;
  resourceId: string;
  resourceVersion: string;
  agentId?: string | undefined;
  agentVersion?: string | undefined;
  toolId?: string | undefined;
  toolVersion?: string | undefined;
}

/** Server-owned binding fields, assembled only by DurableService. */
export interface ServerOperationContext {
  principalId: string;
  tenantId: string;
  workspaceId: string;
  decisionReference?: string | undefined;
  expiresAt?: string | undefined;
}

export interface CanonicalOperation extends OperationIntent, ServerOperationContext {
  schemaVersion: typeof OPERATION_SCHEMA_VERSION;
}

export function buildCanonicalOperation(
  intent: OperationIntent,
  server: ServerOperationContext,
): CanonicalOperation {
  return { schemaVersion: OPERATION_SCHEMA_VERSION, ...intent, ...server };
}

/** Server-derived, stable binding references — never accepted from callers. */
export function approvalBindingReference(idempotencyKey: string): string {
  return `approval:${idempotencyKey}`;
}

export function executionBindingReference(idempotencyKey: string): string {
  return `execution:${idempotencyKey}`;
}

function stable(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.map(stable);
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right));
    return Object.fromEntries(entries.map(([key, item]) => [key, stable(item)]));
  }
  return value;
}

/** Canonical JSON with sorted keys; array order is preserved because it is semantically meaningful. */
export function canonicalOperation(spec: CanonicalOperation): string {
  return JSON.stringify(stable(spec));
}

export function operationFingerprint(spec: CanonicalOperation): string {
  return createHash('sha256').update(canonicalOperation(spec)).digest('hex');
}

export function fingerprintsMatch(left: string, right: string): boolean {
  return left.length === 64 && right.length === 64 && left === right;
}
