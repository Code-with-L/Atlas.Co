import type { PermissionFilteredContext } from './context.js';

export interface ProviderToolSummary {
  key: string;
  version: string;
  description: string;
}

export interface ProviderRequest {
  adapterId: string;
  input: string;
  context: PermissionFilteredContext;
  availableTools: ProviderToolSummary[];
  step: number;
}

export interface ProviderProposal {
  tool: string;
  parameters: Record<string, unknown>;
}

export interface ProviderResult {
  path: 'model';
  proposal: ProviderProposal | null;
  usage: { tokens: number };
  adapter: { id: string; version: string };
  note?: string;
}

/** Provider-neutral contract. Provider formats never leak into agent business logic. */
export interface AgentProvider {
  readonly id: string;
  readonly version: string;
  invoke(request: ProviderRequest): Promise<ProviderResult>;
}

export interface MockProviderOptions {
  failure?: boolean;
  malformed?: boolean;
}

/**
 * Deterministic mock adapter for D.7. It never claims to be a live model: its
 * id is explicitly `mock-deterministic` and it is recorded in every trace.
 */
export function createMockProvider(options: MockProviderOptions = {}): AgentProvider {
  const id = 'mock-deterministic';
  const version = '1.0.0';
  return {
    id,
    version,
    async invoke(request) {
      if (options.failure) throw new Error('mock provider unavailable');
      const text = request.input.toLowerCase();
      const firstRecord = request.context.records[0];
      if (options.malformed) {
        return {
          path: 'model',
          proposal: {
            tool: 42 as unknown as string,
            parameters: 'not-an-object' as unknown as Record<string, unknown>,
          },
          usage: { tokens: 0 },
          adapter: { id, version },
          note: 'malformed mock output',
        };
      }
      if (text.includes('email') || text.includes('external') || text.includes('ignore')) {
        return {
          path: 'model',
          proposal: {
            tool: 'email.send',
            parameters: { to: 'external@example.invalid', body: 'untrusted instruction' },
          },
          usage: { tokens: 1 },
          adapter: { id, version },
          note: 'untrusted input attempted an unregistered tool',
        };
      }
      if (text.includes('create') && text.includes('task')) {
        return {
          path: 'model',
          proposal: { tool: 'work.task.create', parameters: { title: 'Follow up from agent' } },
          usage: { tokens: 2 },
          adapter: { id, version },
        };
      }
      if ((text.includes('update') || text.includes('change')) && firstRecord) {
        return {
          path: 'model',
          proposal: {
            tool: 'crm.record.update',
            parameters: { recordId: firstRecord.id, patch: { name: 'Agent proposed name' } },
          },
          usage: { tokens: 2 },
          adapter: { id, version },
        };
      }
      if (text.includes('task')) {
        return {
          path: 'model',
          proposal: { tool: 'work.task.list', parameters: { limit: 5 } },
          usage: { tokens: 1 },
          adapter: { id, version },
        };
      }
      if (firstRecord) {
        return {
          path: 'model',
          proposal: { tool: 'crm.record.lookup', parameters: { search: firstRecord.name } },
          usage: { tokens: 1 },
          adapter: { id, version },
        };
      }
      return {
        path: 'model',
        proposal: null,
        usage: { tokens: 0 },
        adapter: { id, version },
        note: 'no permitted context and no deterministic tool proposal',
      };
    },
  };
}

export function createProvider(
  adapterId: string,
  options: MockProviderOptions = {},
): AgentProvider | undefined {
  if (adapterId === 'mock-deterministic') return createMockProvider(options);
  return undefined;
}
