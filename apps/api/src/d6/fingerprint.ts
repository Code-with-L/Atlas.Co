import { createHash } from 'node:crypto';

export interface OperationSpec {
  operationType: string;
  parameters: Record<string, unknown>;
  resourceType: string;
  resourceId: string;
  resourceVersion: string;
  principalId: string;
  tenantId: string;
  workspaceId: string;
  decisionReference: string;
  expiresAt: string;
  agentId?: string | undefined;
  agentVersion?: string | undefined;
  toolId?: string | undefined;
  toolVersion?: string | undefined;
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
export function canonicalOperation(spec: OperationSpec): string {
  return JSON.stringify(stable(spec));
}

export function operationFingerprint(spec: OperationSpec): string {
  return createHash('sha256').update(canonicalOperation(spec)).digest('hex');
}

export function fingerprintsMatch(left: string, right: string): boolean {
  return left.length === 64 && right.length === 64 && left === right;
}
