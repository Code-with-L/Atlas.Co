import { randomUUID } from 'node:crypto';
import { appendAudit } from '../authorization/audit.js';
import type { Scope as GatewayScope, TrustGateway } from '../authorization/gateway.js';
import type { Action } from '../authorization/policy.js';
import type { CrmService } from '../crm/service.js';
import type { Database, Queryable } from '../db/database.js';
import type { DurableService } from '../d6/service.js';
import { conflict, forbidden, notFound } from '../http/errors.js';
import type { Principal } from '../identity/principal.js';
import { insertOrganizationMembership, insertWorkspaceMembership } from '../tenancy/repository.js';
import type { WorkService } from '../work/service.js';
import type { AgentProvider } from './provider.js';
import { AgentRuntime, type AgentIdentity, type RunRequest, type RuntimeFrame } from './runtime.js';
import {
  AGENT_ISSUER,
  appendTrace,
  getAgent,
  getRun,
  nextTraceSequence,
  getVersion,
  insertAgent,
  insertAgentPrincipal,
  insertRun,
  insertVersion,
  latestVersion,
  listAgents,
  listRuns,
  listTrace,
  listVersions,
  setAgentStatus,
  updateRun,
  type AgentRow,
  type AgentStatus,
  type AgentVersionRow,
  type AgentRunRow,
  type Scope,
  type TraceRow,
} from './repository.js';
import { getTool, listTools } from './tools.js';

export interface AgentContext {
  principal?: Principal | undefined;
  scope: GatewayScope;
  correlationId: string;
}

const DEFAULT_BUDGET = {
  maxSteps: 6,
  maxToolCalls: 6,
  maxProviderCalls: 2,
};

export type ProviderFactory = (adapterId: string) => AgentProvider | undefined;

export class AgentService {
  private readonly runtime: AgentRuntime;

  constructor(
    private readonly database: Database,
    private readonly gateway: TrustGateway,
    private readonly durable: DurableService,
    crm: CrmService | undefined,
    work: WorkService | undefined,
    providerFor?: ProviderFactory,
  ) {
    this.runtime = new AgentRuntime({ gateway, durable, crm, work, providerFor });
  }

  private scope(ctx: AgentContext): Scope {
    if (!ctx.scope.organizationId || !ctx.scope.workspaceId) throw forbidden(ctx.correlationId);
    return {
      organizationId: ctx.scope.organizationId,
      workspaceId: ctx.scope.workspaceId,
    };
  }

  private clientContext(ctx: AgentContext, actorId: string) {
    return { actorId, correlationId: ctx.correlationId, ...this.scope(ctx) };
  }

  private async authorize(ctx: AgentContext, action: Action, resource: string): Promise<string> {
    if (!ctx.principal) throw forbidden(ctx.correlationId);
    const decision = await this.gateway.authorize(
      ctx.principal,
      ctx.scope,
      action,
      resource,
      ctx.correlationId,
    );
    return decision.reference;
  }

  private async audit(
    client: Queryable,
    ctx: AgentContext,
    actorId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    reference: string,
    detail: Record<string, unknown>,
  ): Promise<void> {
    await appendAudit(client, {
      ...this.scope(ctx),
      actorUserId: actorId,
      action,
      resourceType,
      resourceId,
      correlationId: ctx.correlationId,
      decisionReference: reference,
      detail,
    });
  }

  private identity(agent: AgentRow, version: AgentVersionRow): AgentIdentity {
    return {
      agent,
      version,
      principal: {
        userId: agent.agent_principal_id,
        sessionId: '',
        issuer: AGENT_ISSUER,
        subject: `agent:${agent.id}`,
        email: null,
        displayName: agent.name,
        credentialVersion: 1,
      },
    };
  }

  async createAgent(
    ctx: AgentContext,
    input: {
      name: string;
      description?: string | undefined;
      instructions: string;
      toolKeys: string[];
      budget?: Record<string, unknown> | undefined;
      providerAdapter?: string | undefined;
    },
  ): Promise<{ agent: AgentRow; version: AgentVersionRow }> {
    const reference = await this.authorize(ctx, 'agent.manage', 'ai_agent');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    const principalId = randomUUID();
    const agentId = randomUUID();
    for (const key of input.toolKeys) {
      if (!getTool(key)) throw conflict(`Tool '${key}' is not registered.`);
    }
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        await insertAgentPrincipal(client, { id: principalId, agentId });
        const agent = await insertAgent(client, scope, {
          id: agentId,
          name: input.name,
          description: input.description ?? '',
          agentPrincipalId: principalId,
          createdBy: actorId,
        });
        await insertOrganizationMembership(client, scope.organizationId, principalId, 'member');
        await insertWorkspaceMembership(
          client,
          scope.organizationId,
          scope.workspaceId,
          principalId,
          'member',
        );
        const version = await insertVersion(client, scope, {
          id: randomUUID(),
          agentId: agent.id,
          version: 1,
          instructions: input.instructions,
          configuration: {},
          toolKeys: input.toolKeys,
          budget: { ...DEFAULT_BUDGET, ...(input.budget ?? {}) },
          providerAdapter: input.providerAdapter ?? 'mock-deterministic',
          createdBy: actorId,
        });
        await this.audit(client, ctx, actorId, 'agent.created', 'ai_agent', agent.id, reference, {
          name: input.name,
          toolKeys: input.toolKeys,
          agentPrincipalId: principalId,
        });
        return { agent, version };
      },
    );
  }

  async listAgents(ctx: AgentContext): Promise<AgentRow[]> {
    await this.authorize(ctx, 'agent.run.read', 'ai_agent');
    const scope = this.scope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, ctx.principal?.userId ?? ''),
      (client) => listAgents(client, scope),
    );
  }

  async getAgent(
    ctx: AgentContext,
    id: string,
  ): Promise<{ agent: AgentRow; versions: AgentVersionRow[] }> {
    await this.authorize(ctx, 'agent.run.read', 'ai_agent');
    const scope = this.scope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, ctx.principal?.userId ?? ''),
      async (client) => {
        const agent = await getAgent(client, scope, id);
        if (!agent) throw notFound();
        return { agent, versions: await listVersions(client, scope, id) };
      },
    );
  }

  async createVersion(
    ctx: AgentContext,
    id: string,
    input: {
      instructions: string;
      description?: string | undefined;
      toolKeys: string[];
      budget?: Record<string, unknown> | undefined;
      providerAdapter?: string | undefined;
    },
  ): Promise<AgentVersionRow> {
    const reference = await this.authorize(ctx, 'agent.manage', 'ai_agent_version');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    for (const key of input.toolKeys) {
      if (!getTool(key)) throw conflict(`Tool '${key}' is not registered.`);
    }
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const agent = await getAgent(client, scope, id);
        if (!agent) throw notFound();
        const current = await latestVersion(client, scope, id);
        if (!current) throw conflict('Agent has no configuration version.');
        const version = await insertVersion(client, scope, {
          id: randomUUID(),
          agentId: id,
          version: current.version + 1,
          instructions: input.instructions,
          configuration: {},
          toolKeys: input.toolKeys,
          budget: { ...current.budget, ...(input.budget ?? {}) },
          providerAdapter: input.providerAdapter ?? current.provider_adapter,
          createdBy: actorId,
        });
        if (input.description) {
          await client.query(
            `UPDATE ai_agent SET description = $3, updated_at = now()
           WHERE organization_id = $1 AND workspace_id = $2 AND id = $4`,
            [scope.organizationId, scope.workspaceId, input.description, id],
          );
        }
        await this.audit(
          client,
          ctx,
          actorId,
          'agent.version.created',
          'ai_agent_version',
          version.id,
          reference,
          {
            agentId: id,
            version: version.version,
            toolKeys: version.tool_keys,
          },
        );
        return version;
      },
    );
  }

  async setStatus(ctx: AgentContext, id: string, status: AgentStatus): Promise<AgentRow> {
    const reference = await this.authorize(ctx, 'agent.manage', 'ai_agent');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const updated = await setAgentStatus(client, scope, id, status);
        if (!updated) throw notFound();
        await this.audit(client, ctx, actorId, `agent.${status}`, 'ai_agent', id, reference, {});
        return updated;
      },
    );
  }

  async listTools(ctx: AgentContext) {
    await this.authorize(ctx, 'agent.run.read', 'ai_tool');
    return listTools().map((tool) => ({
      key: tool.key,
      version: tool.version,
      description: tool.description,
      requiredAction: tool.requiredAction,
      riskTier: tool.riskTier,
      approvalRequired: tool.approvalRequired,
      idempotent: tool.idempotent,
    }));
  }

  async startRun(
    ctx: AgentContext,
    agentId: string,
    request: RunRequest,
  ): Promise<{ run: AgentRunRow; outcome: Record<string, unknown>; trace: TraceRow[] }> {
    const reference = await this.authorize(ctx, 'agent.execute', 'ai_agent_run');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    if (!ctx.principal) throw forbidden(ctx.correlationId);
    const requester = ctx.principal;
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const agent = await getAgent(client, scope, agentId);
        if (!agent) throw notFound();
        if (agent.status !== 'enabled') throw conflict('Agent is disabled.');
        const version = await latestVersion(client, scope, agentId);
        if (!version) throw conflict('Agent has no configuration version.');
        const identity = this.identity(agent, version);
        if (request.tool && !version.tool_keys.includes(request.tool.key)) {
          throw conflict('Tool is not in the pinned agent version allowlist.');
        }
        const run = await insertRun(client, scope, {
          id: randomUUID(),
          agentId,
          versionId: version.id,
          principalId: agent.agent_principal_id,
          requestedBy: actorId,
          budget: version.budget,
        });
        await this.audit(
          client,
          ctx,
          actorId,
          'agent.run.started',
          'ai_agent_run',
          run.id,
          reference,
          {
            agentId,
            agentVersion: version.version,
            agentPrincipalId: agent.agent_principal_id,
          },
        );
        const frame: RuntimeFrame = {
          client,
          scope,
          requester,
          identity,
          run,
          correlationId: ctx.correlationId,
        };
        const outcome = await this.runtime.execute(frame, request);
        return {
          run: (await getRun(client, scope, run.id)) ?? run,
          outcome: outcome.outcome,
          trace: await listTrace(client, scope, run.id),
        };
      },
    );
  }

  async resumeRun(
    ctx: AgentContext,
    runId: string,
    request: RunRequest,
  ): Promise<{ run: AgentRunRow; outcome: Record<string, unknown>; trace: TraceRow[] }> {
    if (!request.input.trim()) throw conflict('A confirmation request is required.');
    const reference = await this.authorize(ctx, 'agent.execute', 'ai_agent_run');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    if (!ctx.principal) throw forbidden(ctx.correlationId);
    const requester = ctx.principal;
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const run = await getRun(client, scope, runId);
        if (!run) throw notFound();
        if (run.status !== 'awaiting_approval') throw conflict('Run is not awaiting approval.');
        const agent = await getAgent(client, scope, run.agent_id);
        const version = await getVersion(client, scope, run.agent_version_id);
        if (!agent || !version) throw notFound();
        const approvalId = (run.outcome as { approvalId?: string } | null)?.approvalId;
        if (!approvalId) throw conflict('Run has no linked approval.');
        const frame: RuntimeFrame = {
          client,
          scope,
          requester,
          identity: this.identity(agent, version),
          run,
          correlationId: ctx.correlationId,
        };
        const outcome = await this.runtime.resumeAfterApproval(frame, approvalId);
        await this.audit(
          client,
          ctx,
          actorId,
          'agent.run.resumed',
          'ai_agent_run',
          runId,
          reference,
          {
            approvalId,
            status: outcome.status,
          },
        );
        return {
          run: (await getRun(client, scope, runId)) ?? run,
          outcome: outcome.outcome,
          trace: await listTrace(client, scope, runId),
        };
      },
    );
  }

  async cancelRun(ctx: AgentContext, runId: string): Promise<AgentRunRow> {
    const reference = await this.authorize(ctx, 'agent.manage', 'ai_agent_run');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const run = await getRun(client, scope, runId);
        if (!run) throw notFound();
        if (run.status === 'completed' || run.status === 'failed' || run.status === 'halted') {
          throw conflict('Run is already terminal.');
        }
        if (run.d6_execution_id) {
          try {
            await this.durable.cancelExecution(
              { principal: ctx.principal, scope, correlationId: ctx.correlationId },
              run.d6_execution_id,
            );
          } catch {
            // The halt reason on the agent run remains authoritative.
          }
        }
        const updated = await updateRun(client, scope, runId, {
          status: 'halted',
          haltReason: 'Authorised user activated the kill switch.',
          outcome: { reason: 'Agent run halted by authorised user.' },
        });
        if (!updated) throw notFound();
        const sequence = await nextTraceSequence(client, scope, runId);
        await appendTrace(client, scope, {
          runId,
          sequence,
          eventType: 'run.halted',
          actorId,
          principalId: actorId,
          detail: { reason: 'kill_switch' },
        });
        await this.audit(
          client,
          ctx,
          actorId,
          'agent.run.halted',
          'ai_agent_run',
          runId,
          reference,
          {
            reason: 'kill_switch',
          },
        );
        return updated;
      },
    );
  }

  async getRun(
    ctx: AgentContext,
    id: string,
  ): Promise<{
    run: AgentRunRow;
    trace: TraceRow[];
    agent: AgentRow;
    version: AgentVersionRow;
    approval: Record<string, unknown> | null;
  }> {
    await this.authorize(ctx, 'agent.run.read', 'ai_agent_run');
    const scope = this.scope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, ctx.principal?.userId ?? ''),
      async (client) => {
        const run = await getRun(client, scope, id);
        if (!run) throw notFound();
        const agent = await getAgent(client, scope, run.agent_id);
        const version = await getVersion(client, scope, run.agent_version_id);
        if (!agent || !version) throw notFound();
        const approvalId = (run.outcome as { approvalId?: string } | null)?.approvalId;
        const approval = approvalId
          ? ((await this.durable.getApproval(
              { principal: ctx.principal, scope, correlationId: ctx.correlationId },
              approvalId,
            )) as unknown as Record<string, unknown>)
          : null;
        return { run, trace: await listTrace(client, scope, id), agent, version, approval };
      },
    );
  }

  async listRuns(ctx: AgentContext): Promise<AgentRunRow[]> {
    await this.authorize(ctx, 'agent.run.read', 'ai_agent_run');
    const scope = this.scope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, ctx.principal?.userId ?? ''),
      (client) => listRuns(client, scope),
    );
  }
}
