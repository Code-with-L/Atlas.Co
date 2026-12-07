import { appendAudit } from '../authorization/audit.js';
import type { TrustGateway } from '../authorization/gateway.js';
import type { Queryable } from '../db/database.js';
import type { DurableService, D6Context } from '../d6/service.js';
import type { OperationIntent } from '../d6/fingerprint.js';
import type { Principal } from '../identity/principal.js';
import type { CrmService } from '../crm/service.js';
import type { WorkService } from '../work/service.js';
import { ContextAssembler } from './context.js';
import {
  appendTrace,
  consumeBudget,
  getRun,
  nextTraceSequence,
  updateRun,
  type AgentRow,
  type AgentRunRow,
  type AgentVersionRow,
  type BudgetCounter,
  type RunStatus,
  type Scope,
} from './repository.js';
import type { AgentProvider } from './provider.js';
import { getTool, parseToolInput, validateToolOutput, type ToolDeclaration } from './tools.js';

export interface AgentIdentity {
  agent: AgentRow;
  version: AgentVersionRow;
  principal: Principal;
}

export interface RunRequest {
  input: string;
  tool?: { key: string; parameters: Record<string, unknown> } | undefined;
  idempotencyKey: string;
}

export interface RuntimeOutcome {
  status: RunStatus;
  outcome: Record<string, unknown>;
  haltReason?: string | undefined;
  approvalId?: string | undefined;
  d6ExecutionId?: string | undefined;
}

export interface RuntimeFrame {
  client: Queryable;
  scope: Scope;
  requester: Principal;
  identity: AgentIdentity;
  run: AgentRunRow;
  correlationId: string;
}

export interface RuntimeDeps {
  gateway: TrustGateway;
  durable: DurableService;
  crm: CrmService | undefined;
  work: WorkService | undefined;
  providerFor?: ((adapterId: string) => AgentProvider | undefined) | undefined;
}

interface BudgetState {
  maxSteps: number;
  maxToolCalls: number;
  maxProviderCalls: number;
  steps: number;
  toolCalls: number;
  providerCalls: number;
}

/** Provider-neutral, deterministic-first orchestrator. The model never decides authority. */
export class AgentRuntime {
  private readonly contextAssembler: ContextAssembler;

  constructor(private readonly deps: RuntimeDeps) {
    this.contextAssembler = new ContextAssembler({
      crm: deps.crm,
      work: deps.work,
      gateway: deps.gateway,
    });
  }

  private d6(frame: RuntimeFrame): D6Context {
    return {
      principal: frame.requester,
      scope: frame.scope,
      correlationId: frame.correlationId,
    };
  }

  private worker(frame: RuntimeFrame): D6Context {
    return { scope: frame.scope, correlationId: frame.correlationId };
  }

  private async trace(frame: RuntimeFrame, eventType: string, detail: Record<string, unknown>) {
    const sequence = await nextTraceSequence(frame.client, frame.scope, frame.run.id);
    await appendTrace(frame.client, frame.scope, {
      runId: frame.run.id,
      sequence,
      eventType,
      actorId: frame.identity.principal.userId,
      principalId: frame.identity.principal.userId,
      detail: redact(detail),
    });
  }

  /**
   * Limits come from the pinned version; counters come from the durable run.
   * Counters are never reconstructed from in-memory state, so approval waits
   * and resumes cannot reset them.
   */
  private budget(frame: RuntimeFrame): BudgetState {
    const limits = frame.run.budget ?? {};
    const consumed = frame.run.budget_consumed ?? {};
    return {
      maxSteps: numberOr(limits.maxSteps, 6),
      maxToolCalls: numberOr(limits.maxToolCalls, 6),
      maxProviderCalls: numberOr(limits.maxProviderCalls, 2),
      steps: numberOr(consumed.steps, 0),
      toolCalls: numberOr(consumed.toolCalls, 0),
      providerCalls: numberOr(consumed.providerCalls, 0),
    };
  }

  /** Reserve one unit atomically in PostgreSQL; false means the run cannot spend more. */
  private async consume(frame: RuntimeFrame, counter: BudgetCounter): Promise<boolean> {
    const updated = await consumeBudget(frame.client, frame.scope, frame.run.id, counter);
    if (!updated) return false;
    frame.run = updated;
    return true;
  }

  private async halted(frame: RuntimeFrame): Promise<boolean> {
    const current = await getRun(frame.client, frame.scope, frame.run.id);
    if (!current) return true;
    return (
      current.status === 'halted' ||
      current.status === 'completed' ||
      current.status === 'failed' ||
      current.status === 'unresolved'
    );
  }

  private async persist(frame: RuntimeFrame, outcome: RuntimeOutcome): Promise<RuntimeOutcome> {
    await updateRun(frame.client, frame.scope, frame.run.id, {
      status: outcome.status,
      outcome: outcome.outcome,
      haltReason: outcome.haltReason ?? null,
      d6ExecutionId: outcome.d6ExecutionId ?? null,
    });
    await appendAudit(frame.client, {
      ...frame.scope,
      actorUserId: frame.identity.principal.userId,
      action: `agent.run.${outcome.status}`,
      resourceType: 'ai_agent_run',
      resourceId: frame.run.id,
      correlationId: frame.correlationId,
      detail: {
        requesterId: frame.requester.userId,
        agentId: frame.identity.agent.id,
        agentVersion: frame.identity.version.version,
        haltReason: outcome.haltReason ?? null,
      },
    });
    return outcome;
  }

  async execute(frame: RuntimeFrame, request: RunRequest): Promise<RuntimeOutcome> {
    await updateRun(frame.client, frame.scope, frame.run.id, { status: 'running' });

    const context = await this.contextAssembler.assemble(
      frame.requester,
      frame.identity.principal,
      frame.scope,
      frame.correlationId,
    );
    await this.trace(frame, 'context.assembled', {
      references: context.references,
      denied: context.denied,
      scope: frame.scope,
    });

    if (await this.halted(frame)) {
      return this.persist(frame, halt('Kill switch activated before tool execution.'));
    }

    let proposal: { key: string; parameters: Record<string, unknown> } | null = null;
    let path: 'deterministic' | 'model' = 'deterministic';
    if (request.tool) {
      proposal = request.tool;
    } else {
      const provider = this.deps.providerFor?.(frame.identity.version.provider_adapter);
      if (!provider) {
        return this.persist(
          frame,
          fail('provider_unavailable', 'Provider adapter is not registered.'),
        );
      }
      if (await this.halted(frame))
        return this.persist(frame, halt('Kill switch activated before provider call.'));
      if (!(await this.consume(frame, 'providerCalls'))) {
        return this.persist(frame, halt('Provider call budget exhausted.'));
      }
      const availableTools = frame.identity.version.tool_keys
        .map((key) => getTool(key))
        .filter((tool): tool is ToolDeclaration => Boolean(tool))
        .map((tool) => ({ key: tool.key, version: tool.version, description: tool.description }));
      try {
        const result = await provider.invoke({
          adapterId: provider.id,
          input: request.input,
          context,
          availableTools,
          step: this.budget(frame).steps,
        });
        await this.trace(frame, 'provider.invoked', {
          adapterId: result.adapter.id,
          adapterVersion: result.adapter.version,
          path: result.path,
          tokens: result.usage.tokens,
        });
        if (result.proposal && typeof result.proposal.tool === 'string') {
          proposal = {
            key: result.proposal.tool,
            parameters:
              result.proposal.parameters && typeof result.proposal.parameters === 'object'
                ? (result.proposal.parameters as Record<string, unknown>)
                : {},
          };
        }
        path = result.path;
      } catch {
        return this.persist(frame, fail('provider_failed', 'Provider invocation failed.'));
      }
      if (!proposal) {
        return this.persist(frame, {
          status: 'completed',
          outcome: {
            path,
            answer: 'No permitted tool proposal was produced.',
            contextReferences: context.references.length,
          },
        });
      }
    }

    await this.trace(frame, 'tool.proposed', {
      path,
      tool: proposal.key,
      parameters: proposal.parameters,
    });
    return this.runProposal(frame, proposal);
  }

  async resume(frame: RuntimeFrame, request: RunRequest): Promise<RuntimeOutcome> {
    if (await this.halted(frame))
      return this.persist(frame, halt('Kill switch activated before resume.'));
    if (!request.tool)
      return this.persist(frame, fail('invalid_resume', 'A tool proposal is required to resume.'));
    return this.runProposal(frame, request.tool);
  }

  private async runProposal(
    frame: RuntimeFrame,
    proposal: { key: string; parameters: Record<string, unknown> },
  ): Promise<RuntimeOutcome> {
    if (await this.halted(frame))
      return this.persist(frame, halt('Kill switch activated before tool authorization.'));
    if (!(await this.consume(frame, 'steps'))) {
      return this.persist(frame, halt('Step budget exhausted.'));
    }
    // Accounting policy: rejected and unauthorized proposals are not successful
    // tool calls. Check the limit before authorization, but only reserve a
    // tool call after TrustGateway has authorized the operation.
    const available = this.budget(frame);
    if (available.toolCalls >= available.maxToolCalls) {
      return this.persist(frame, halt('Tool call budget exhausted.'));
    }

    const tool = getTool(proposal.key);
    if (!tool || !frame.identity.version.tool_keys.includes(proposal.key)) {
      await this.trace(frame, 'tool.rejected', {
        tool: proposal.key,
        reason: 'not_registered_for_agent',
      });
      return this.persist(
        frame,
        fail('tool_not_allowed', 'The proposed tool is not registered for this agent.'),
      );
    }

    let parameters: Record<string, unknown>;
    try {
      parameters = parseToolInput(tool, proposal.parameters);
    } catch {
      await this.trace(frame, 'tool.rejected', { tool: tool.key, reason: 'invalid_parameters' });
      return this.persist(
        frame,
        fail('invalid_tool_parameters', 'Tool parameters failed validation.'),
      );
    }

    try {
      await this.deps.gateway.authorize(
        frame.identity.principal,
        frame.scope,
        tool.requiredAction,
        `agent_tool:${tool.key}`,
        frame.correlationId,
      );
    } catch {
      await this.trace(frame, 'tool.denied', { tool: tool.key, action: tool.requiredAction });
      return this.persist(
        frame,
        fail('tool_denied', 'The agent principal is not authorized for this operation.'),
      );
    }
    if (!(await this.consume(frame, 'toolCalls'))) {
      return this.persist(frame, halt('Tool call budget exhausted.'));
    }
    await this.trace(frame, 'tool.authorized', { tool: tool.key, action: tool.requiredAction });

    const operation = await this.operationFor(frame, tool, parameters);

    if (tool.approvalRequired) {
      const approval = await this.deps.durable.requestApproval(this.d6(frame), {
        operation,
        idempotencyKey: `agent-approval:${frame.run.id}`,
        reason: `Agent ${frame.identity.agent.name} requested ${tool.key}`,
      });
      const outcome = {
        approvalId: approval.id,
        operation: approval.fingerprint_input,
        fingerprint: approval.operation_fingerprint,
        expiresAt: approval.expires_at.toISOString(),
        tool: tool.key,
        version: tool.version,
      };
      await updateRun(frame.client, frame.scope, frame.run.id, {
        status: 'awaiting_approval',
        outcome,
      });
      await this.trace(frame, 'approval.requested', {
        approvalId: approval.id,
        operation: approval.fingerprint_input,
        fingerprint: approval.operation_fingerprint,
        expiresAt: approval.expires_at.toISOString(),
      });
      return { status: 'awaiting_approval', outcome };
    }

    const consequential = tool.riskTier !== 'read_only';
    let d6ExecutionId: string | undefined;
    if (consequential) {
      const execution = await this.deps.durable.initiateExecution(this.d6(frame), {
        operation,
        idempotencyKey: `agent-execution:${frame.run.id}`,
      });
      d6ExecutionId = execution.id;
      await this.deps.durable.transitionExecution(this.worker(frame), execution.id, {
        toStatus: 'queued',
      });
      const claimed = await this.deps.durable.claimExecutionById(
        this.worker(frame),
        execution.id,
        'agent-runtime',
        300,
      );
      if (!claimed?.lease_token) {
        return this.persist(
          frame,
          fail('execution_claim_failed', 'Durable execution could not be claimed.'),
        );
      }
    }

    try {
      const result = await this.executeTool(frame, tool, parameters);
      validateToolOutput(tool, result);
      await this.trace(frame, 'tool.executed', { tool: tool.key, result });
      if (d6ExecutionId) {
        const run = await getRun(frame.client, frame.scope, frame.run.id);
        const execution = await this.deps.durable.getExecution(this.d6(frame), d6ExecutionId);
        await this.deps.durable.transitionExecution(this.worker(frame), d6ExecutionId, {
          toStatus: 'completed',
          leaseToken: execution.execution.lease_token ?? undefined,
          outcome: { tool: tool.key, runId: frame.run.id },
        });
        void run;
      }
      return this.persist(frame, {
        status: 'completed',
        outcome: { tool: tool.key, version: tool.version, result, d6ExecutionId },
        d6ExecutionId,
      });
    } catch {
      if (d6ExecutionId) {
        try {
          await this.deps.durable.transitionExecution(this.worker(frame), d6ExecutionId, {
            toStatus: 'failed',
            failureClass: 'permanent',
            reason: 'Agent tool execution failed.',
          });
        } catch {
          // The original failure remains authoritative.
        }
      }
      await this.trace(frame, 'tool.failed', { tool: tool.key });
      return this.persist(frame, fail('tool_failed', 'The tool could not complete.'));
    }
  }

  /** Rebuild the exact operation for D.6 from server-owned agent/tool identity. */
  private async operationFor(
    frame: RuntimeFrame,
    tool: ToolDeclaration,
    parameters: Record<string, unknown>,
  ): Promise<OperationIntent> {
    let resourceId = frame.scope.workspaceId;
    let resourceVersion = '1';
    let resourceType = 'workspace';
    if (typeof parameters.recordId === 'string') {
      resourceId = parameters.recordId;
      resourceType = 'crm_record';
      try {
        const record = await this.deps.crm?.getRecord(
          { principal: frame.requester, scope: frame.scope, correlationId: frame.correlationId },
          parameters.recordId,
        );
        resourceVersion = String(record?.record.created_at.toISOString() ?? '1');
      } catch {
        resourceVersion = '1';
      }
    }
    return {
      operationType: tool.requiredAction,
      parameters: {
        ...parameters,
        agentId: frame.identity.agent.id,
        agentPrincipalId: frame.identity.principal.userId,
        toolKey: tool.key,
      },
      resourceType,
      resourceId,
      resourceVersion,
      agentId: frame.identity.agent.id,
      agentVersion: String(frame.identity.version.version),
      toolVersion: `${tool.key}@${tool.version}`,
    };
  }

  private async executeTool(
    frame: RuntimeFrame,
    tool: ToolDeclaration,
    parameters: Record<string, unknown>,
  ): Promise<unknown> {
    const ctx = {
      principal: frame.requester,
      scope: frame.scope,
      correlationId: frame.correlationId,
    };
    switch (tool.handlerKey) {
      case 'crm.record.lookup': {
        if (typeof parameters.recordId === 'string') {
          const record = await this.deps.crm?.getRecord(ctx, parameters.recordId);
          return record
            ? [{ id: record.record.id, name: record.record.name, type: record.record.record_type }]
            : [];
        }
        const page = await this.deps.crm?.listRecords(ctx, {
          limit: typeof parameters.limit === 'number' ? parameters.limit : 10,
          offset: 0,
          sort: 'name',
          search: typeof parameters.search === 'string' ? parameters.search : undefined,
        });
        return (page?.records ?? []).map((record) => ({
          id: record.id,
          name: record.name,
          type: record.record_type,
        }));
      }
      case 'work.task.list': {
        const page = await this.deps.work?.listTasks(ctx, {
          limit: typeof parameters.limit === 'number' ? parameters.limit : 10,
          offset: 0,
          sort: 'due_date',
          status:
            parameters.status === 'open' || parameters.status === 'completed'
              ? parameters.status
              : undefined,
        });
        return (page?.tasks ?? []).map((task) => ({
          id: task.id,
          title: task.title,
          status: task.status,
        }));
      }
      case 'work.activity.list': {
        const items = await this.deps.work?.listActivities(ctx, {
          limit: typeof parameters.limit === 'number' ? parameters.limit : 10,
          relatedRecordId:
            typeof parameters.relatedRecordId === 'string' ? parameters.relatedRecordId : undefined,
        });
        return (items ?? []).map((item) => ({
          id: item.id,
          activityType: item.activity_type,
          summary: item.summary,
        }));
      }
      case 'crm.record.update': {
        const patch: Record<string, unknown> = {};
        const source = parameters.patch as Record<string, unknown>;
        for (const field of ['name', 'company', 'stage']) {
          if (typeof source[field] === 'string') patch[field] = source[field];
        }
        const updated = await this.deps.crm?.updateRecord(
          ctx,
          parameters.recordId as string,
          patch as Parameters<NonNullable<CrmService>['updateRecord']>[2],
        );
        return { id: updated?.id ?? parameters.recordId, updated: Boolean(updated) };
      }
      case 'work.task.create': {
        const created = await this.deps.work?.createTask(ctx, {
          title: parameters.title as string,
          relatedRecordId:
            typeof parameters.relatedRecordId === 'string' ? parameters.relatedRecordId : undefined,
          dueDate: typeof parameters.dueDate === 'string' ? parameters.dueDate : undefined,
        });
        if (!created) throw new Error('Task was not created.');
        return { id: created.id, title: created.title };
      }
      default:
        throw new Error(`No ATLAS handler for ${tool.handlerKey}.`);
    }
  }

  async resumeAfterApproval(frame: RuntimeFrame, approvalId: string): Promise<RuntimeOutcome> {
    if (await this.halted(frame)) {
      return this.persist(frame, halt('Kill switch activated before resume.'));
    }
    const current = await getRun(frame.client, frame.scope, frame.run.id);
    if (!current || current.status !== 'awaiting_approval') {
      return this.persist(frame, fail('run_not_resumable', 'The run is not awaiting approval.'));
    }
    // Resume reuses the run's persisted counters instead of creating a new budget.
    if (!(await this.consume(frame, 'steps'))) {
      return this.persist(frame, halt('Step budget exhausted.'));
    }
    const approval = await this.deps.durable.getApproval(this.d6(frame), approvalId);
    if (approval.status !== 'approved') {
      return this.persist(frame, fail('approval_not_approved', 'The approval is not active.'));
    }
    const operation = approval.fingerprint_input as unknown as OperationIntent;
    const tool = getTool(String((operation.parameters as Record<string, unknown>)?.toolKey ?? ''));
    if (!tool || !frame.identity.version.tool_keys.includes(tool.key)) {
      return this.persist(
        frame,
        fail('approval_tool_mismatch', 'The approval tool is not registered for this agent.'),
      );
    }
    // Authorization is revalidated at execution time. A denied tool is not a
    // successful tool call and does not spend the tool-call budget.
    try {
      await this.deps.gateway.authorize(
        frame.identity.principal,
        frame.scope,
        tool.requiredAction,
        `agent_tool:${tool.key}`,
        frame.correlationId,
      );
    } catch {
      await this.trace(frame, 'tool.denied', { tool: tool.key, action: tool.requiredAction });
      return this.persist(
        frame,
        fail('tool_denied', 'The agent principal is not authorized for this operation.'),
      );
    }
    if (!(await this.consume(frame, 'toolCalls'))) {
      return this.persist(frame, halt('Tool call budget exhausted.'));
    }
    const params = { ...(operation.parameters as Record<string, unknown>) };
    delete params.agentId;
    delete params.agentPrincipalId;
    delete params.toolKey;
    const execution = await this.deps.durable.initiateExecution(this.d6(frame), {
      operation,
      idempotencyKey: `agent-approval-execution:${frame.run.id}`,
      approvalId,
    });
    await this.deps.durable.transitionExecution(this.worker(frame), execution.id, {
      toStatus: 'queued',
    });
    const claimed = await this.deps.durable.claimExecutionById(
      this.worker(frame),
      execution.id,
      'agent-runtime',
      300,
    );
    if (!claimed?.lease_token) {
      return this.persist(
        frame,
        fail('execution_claim_failed', 'Durable execution could not be claimed.'),
      );
    }
    await this.trace(frame, 'approval.consumed', { approvalId, executionId: execution.id });
    try {
      const result = await this.executeTool(frame, tool, params);
      validateToolOutput(tool, result);
      await this.trace(frame, 'tool.executed', { tool: tool.key, result });
      await this.deps.durable.transitionExecution(this.worker(frame), execution.id, {
        toStatus: 'completed',
        leaseToken: claimed.lease_token,
        outcome: { tool: tool.key, runId: frame.run.id },
      });
      return this.persist(frame, {
        status: 'completed',
        outcome: {
          tool: tool.key,
          version: tool.version,
          result,
          d6ExecutionId: execution.id,
          approvalId,
        },
        d6ExecutionId: execution.id,
      });
    } catch {
      await this.deps.durable.transitionExecution(this.worker(frame), execution.id, {
        toStatus: 'failed',
        failureClass: 'permanent',
        reason: 'Agent tool execution failed after approval.',
      });
      await this.trace(frame, 'tool.failed', { tool: tool.key, afterApproval: true });
      return this.persist(frame, fail('tool_failed', 'The approved tool could not complete.'));
    }
  }
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function redact(detail: Record<string, unknown>): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(detail)) {
    if (/secret|token|password|credential|email|phone/i.test(key)) continue;
    safe[key] = value;
  }
  return safe;
}

function halt(reason: string): RuntimeOutcome {
  return { status: 'halted', outcome: { reason }, haltReason: reason };
}

function fail(code: string, message: string): RuntimeOutcome {
  return { status: 'failed', outcome: { code, reason: message } };
}
