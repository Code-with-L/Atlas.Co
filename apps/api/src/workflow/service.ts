import { createHash, randomUUID } from 'node:crypto';
import { appendAudit } from '../authorization/audit.js';
import type { Scope as GatewayScope, TrustGateway } from '../authorization/gateway.js';
import type { CrmService } from '../crm/service.js';
import { isUuid, type Database, type Queryable } from '../db/database.js';
import type { DurableService } from '../d6/service.js';
import { claimOutbox, markOutboxPublished, type OutboxRow } from '../d6/repository.js';
import { conflict, forbidden, notFound } from '../http/errors.js';
import { WORKER_PRINCIPAL_ID, type Principal } from '../identity/principal.js';
import type { WorkService } from '../work/service.js';
import { INTERNAL_EVENT_PREFIX, CRM_RECORD_EVENT_TYPES } from '../events/platform-events.js';
import { isValidCron, minimumIntervalMinutes, nextCronRun } from './cron.js';
import { WorkflowEngine, type WorkflowRuntimeOptions } from './engine.js';
import {
  conditionSchema,
  getWorkflowAction,
  listWorkflowActions,
  parseActionInput,
} from './registry.js';
import {
  advanceSchedule,
  appendInstanceEvent,
  deleteSteps,
  getDefinition,
  getInstance,
  getInstanceByKey,
  getVersion,
  insertDefinition,
  insertInstance,
  insertStep,
  insertVersion,
  latestPublishedVersion,
  latestVersion,
  listDefinitions,
  listDueSchedules,
  listInstanceEvents,
  listInstances,
  listPublishedDefinitions,
  listStepRuns,
  listSteps,
  listVersions,
  publishVersion,
  setDefinitionEnabled,
  updateDefinitionMeta,
  updateVersionConfig,
  upsertSchedule,
  type DefinitionRow,
  type InstanceRow,
  type Scope,
  type StepRow,
  type VersionRow,
} from './repository.js';
import { z } from 'zod';

export interface WorkflowContext {
  principal?: Principal | undefined;
  scope: GatewayScope;
  correlationId: string;
}

export interface StepInput {
  stepKey: string;
  stepType: 'action' | 'condition' | 'approval' | 'stop';
  actionKey?: string | undefined;
  config?: Record<string, unknown> | undefined;
  condition?: Record<string, unknown> | undefined;
}

export interface DraftInput {
  triggerType: 'manual' | 'record_event' | 'schedule' | 'internal_event';
  triggerConfig?: Record<string, unknown> | undefined;
  steps: StepInput[];
}

export const MAX_WORKFLOW_STEPS = 25;
export const MIN_SCHEDULE_INTERVAL_MINUTES = 5;
export const MAX_CHAIN_DEPTH = 5;
export const INTERNAL_EVENT_ALLOWLIST = [
  'workflow.instance.completed',
  'agent.run.completed',
] as const;

const TRIGGER_EVENT_TYPES = [...CRM_RECORD_EVENT_TYPES, `${INTERNAL_EVENT_PREFIX}*`];

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export function definitionChecksum(
  triggerType: string,
  triggerConfig: Record<string, unknown>,
  steps: Array<Record<string, unknown>>,
): string {
  return createHash('sha256')
    .update(canonicalJson({ triggerType, triggerConfig, steps }))
    .digest('hex');
}

function collectReferences(value: unknown, into: Set<string>): void {
  if (typeof value === 'string' && value.startsWith('$ref:')) into.add(value.slice(5));
  else if (Array.isArray(value)) value.forEach((item) => collectReferences(item, into));
  else if (value && typeof value === 'object') {
    Object.values(value as Record<string, unknown>).forEach((item) =>
      collectReferences(item, into),
    );
  }
}

export interface ValidatedTrigger {
  triggerType: DraftInput['triggerType'];
  triggerConfig: Record<string, unknown>;
}

export function validateTrigger(
  triggerType: DraftInput['triggerType'],
  raw: Record<string, unknown> | undefined,
): ValidatedTrigger {
  const config = raw ?? {};
  const allowedKeys: Record<DraftInput['triggerType'], string[]> = {
    manual: [],
    record_event: ['recordType', 'event'],
    schedule: ['cron'],
    internal_event: ['event'],
  };
  for (const key of Object.keys(config)) {
    if (!allowedKeys[triggerType].includes(key)) throw conflict(`Unknown trigger field '${key}'.`);
  }
  if (triggerType === 'record_event') {
    if (
      config.recordType !== undefined &&
      !['customer', 'company', 'lead', 'opportunity'].includes(String(config.recordType))
    ) {
      throw conflict('Unsupported record type for a record trigger.');
    }
    if (config.event !== undefined && !['created', 'updated'].includes(String(config.event))) {
      throw conflict('Unsupported record event.');
    }
  }
  if (triggerType === 'schedule') {
    const cron = String(config.cron ?? '');
    if (!isValidCron(cron)) throw conflict('A valid five-field cron expression is required.');
    if (minimumIntervalMinutes(cron) < MIN_SCHEDULE_INTERVAL_MINUTES) {
      throw conflict(`Schedules must run at most every ${MIN_SCHEDULE_INTERVAL_MINUTES} minutes.`);
    }
  }
  if (triggerType === 'internal_event') {
    const event = String(config.event ?? '');
    if (!INTERNAL_EVENT_ALLOWLIST.includes(event as (typeof INTERNAL_EVENT_ALLOWLIST)[number])) {
      throw conflict('The internal event is not on the first-release allowlist.');
    }
  }
  return { triggerType, triggerConfig: config };
}

export function validateDraftSteps(input: {
  triggerType: DraftInput['triggerType'];
  steps: StepInput[];
}): void {
  const { steps } = input;
  if (steps.length < 1) throw conflict('A workflow requires at least one step.');
  if (steps.length > MAX_WORKFLOW_STEPS) {
    throw conflict(`A workflow may contain at most ${MAX_WORKFLOW_STEPS} steps.`);
  }
  const keys = new Set<string>();
  for (const [index, step] of steps.entries()) {
    if (!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(step.stepKey)) {
      throw conflict(`Invalid step key at position ${index + 1}.`);
    }
    if (keys.has(step.stepKey)) throw conflict(`Duplicate step key '${step.stepKey}'.`);
    const priorKeys = new Set(keys);
    keys.add(step.stepKey);

    if (step.stepType === 'condition') {
      const parsed = conditionSchema.safeParse(step.condition);
      if (!parsed.success) throw conflict(`Step '${step.stepKey}' requires a valid condition.`);
      const [root, key] = parsed.data.field.split('.');
      if (root === 'steps') {
        if (!key || !priorKeys.has(key)) {
          throw conflict(`Step '${step.stepKey}' references a step that has not run yet.`);
        }
      } else if (root !== 'trigger') {
        throw conflict(`Step '${step.stepKey}' uses an unsupported reference root.`);
      }
    }

    if (step.stepType === 'action' || step.stepType === 'approval') {
      const action = step.actionKey ? getWorkflowAction(step.actionKey) : undefined;
      if (!action) throw conflict(`Step '${step.stepKey}' references an unregistered action.`);
      if (step.stepType === 'approval' && !action.approvalRequired) {
        throw conflict(`Action '${action.key}' does not require approval.`);
      }
      if (step.stepType === 'action' && action.approvalRequired) {
        throw conflict(`Action '${action.key}' must use an approval step.`);
      }
      const references = new Set<string>();
      collectReferences(step.config ?? {}, references);
      for (const reference of references) {
        const [root, key] = reference.split('.');
        if (root === 'trigger') continue;
        if (root === 'steps' && key && priorKeys.has(key)) continue;
        throw conflict(`Step '${step.stepKey}' has an invalid reference '${reference}'.`);
      }
      if (references.size === 0) {
        try {
          parseActionInput(action, step.config ?? {});
        } catch (error) {
          throw conflict(
            `Step '${step.stepKey}' has invalid parameters: ${(error as Error).message}`,
          );
        }
      }
    }
  }
}

function stepToRecord(step: StepRow): Record<string, unknown> {
  return {
    stepKey: step.step_key,
    position: step.position,
    stepType: step.step_type,
    actionKey: step.action_key,
    config: step.config,
    condition: step.condition,
  };
}

export class WorkflowService {
  private readonly engine: WorkflowEngine;

  constructor(
    private readonly database: Database,
    private readonly gateway: TrustGateway,
    private readonly durable: DurableService,
    crm: CrmService | undefined,
    work: WorkService | undefined,
    options?: WorkflowRuntimeOptions | undefined,
  ) {
    this.engine = new WorkflowEngine({
      database,
      gateway,
      durable,
      crm,
      work,
      options,
    });
  }

  private scope(ctx: WorkflowContext): {
    organizationId: string;
    workspaceId: string;
  } {
    if (!ctx.scope.organizationId || !ctx.scope.workspaceId) throw forbidden(ctx.correlationId);
    return {
      organizationId: ctx.scope.organizationId,
      workspaceId: ctx.scope.workspaceId,
    };
  }

  private clientContext(ctx: WorkflowContext, actorId: string) {
    return { actorId, correlationId: ctx.correlationId, ...this.scope(ctx) };
  }

  private async authorize(
    ctx: WorkflowContext,
    action:
      | 'workflow.read'
      | 'workflow.create'
      | 'workflow.publish'
      | 'workflow.execute'
      | 'workflow.cancel'
      | 'workflow.replay',
    resource: string,
  ): Promise<string> {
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
    ctx: WorkflowContext,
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

  // -------------------------------------------------------------------------
  // Registry
  // -------------------------------------------------------------------------

  async createDefinition(
    ctx: WorkflowContext,
    input: { name: string; description?: string | undefined; draft: DraftInput },
  ): Promise<{ definition: DefinitionRow; version: VersionRow; steps: StepRow[] }> {
    const reference = await this.authorize(ctx, 'workflow.create', 'workflow_definition');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    const trigger = validateTrigger(input.draft.triggerType, input.draft.triggerConfig);
    validateDraftSteps({ triggerType: trigger.triggerType, steps: input.draft.steps });
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const definition = await insertDefinition(client, scope, {
          id: randomUUID(),
          name: input.name,
          description: input.description ?? '',
          createdBy: actorId,
        });
        if (!definition) throw conflict('A workflow with this name already exists.');
        const version = await insertVersion(client, scope, {
          id: randomUUID(),
          definitionId: definition.id,
          triggerType: trigger.triggerType,
          triggerConfig: trigger.triggerConfig,
          createdBy: actorId,
        });
        const steps: StepRow[] = [];
        for (const [position, step] of input.draft.steps.entries()) {
          steps.push(
            await insertStep(client, scope, {
              id: randomUUID(),
              versionId: version.id,
              stepKey: step.stepKey,
              position,
              stepType: step.stepType,
              actionKey: step.actionKey ?? null,
              config: step.config ?? {},
              condition: step.condition ?? null,
            }),
          );
        }
        await this.audit(
          client,
          ctx,
          actorId,
          'workflow.created',
          'workflow_definition',
          definition.id,
          reference,
          {
            name: definition.name,
            version: version.version,
          },
        );
        return { definition, version, steps };
      },
    );
  }

  async listDefinitions(ctx: WorkflowContext): Promise<DefinitionRow[]> {
    await this.authorize(ctx, 'workflow.read', 'workflow_definition');
    const scope = this.scope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, ctx.principal?.userId ?? ''),
      (client) => listDefinitions(client, scope),
    );
  }

  async getDefinition(
    ctx: WorkflowContext,
    id: string,
  ): Promise<{
    definition: DefinitionRow;
    versions: VersionRow[];
    executions: InstanceRow[];
    draft: { version: VersionRow; steps: StepRow[] } | null;
  }> {
    await this.authorize(ctx, 'workflow.read', 'workflow_definition');
    const scope = this.scope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, ctx.principal?.userId ?? ''),
      async (client) => {
        const definition = await getDefinition(client, scope, id);
        if (!definition) throw notFound();
        const latest = await latestVersion(client, scope, id);
        return {
          definition,
          versions: await listVersions(client, scope, id),
          executions: (await listInstances(client, scope, 100)).filter(
            (instance) => instance.definition_id === id,
          ),
          draft:
            latest && latest.state === 'draft'
              ? { version: latest, steps: await listSteps(client, scope, latest.id) }
              : null,
        };
      },
    );
  }

  async updateDefinition(
    ctx: WorkflowContext,
    id: string,
    input: { name?: string | undefined; description?: string | undefined },
  ): Promise<DefinitionRow> {
    const reference = await this.authorize(ctx, 'workflow.create', 'workflow_definition');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const updated = await updateDefinitionMeta(client, scope, id, input);
        if (!updated) throw notFound();
        await this.audit(
          client,
          ctx,
          actorId,
          'workflow.updated',
          'workflow_definition',
          id,
          reference,
          {
            fields: Object.keys(input),
          },
        );
        return updated;
      },
    );
  }

  async saveDraft(
    ctx: WorkflowContext,
    id: string,
    draft: DraftInput,
  ): Promise<{ version: VersionRow; steps: StepRow[] }> {
    const reference = await this.authorize(ctx, 'workflow.create', 'workflow_definition');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    const trigger = validateTrigger(draft.triggerType, draft.triggerConfig);
    validateDraftSteps({ triggerType: trigger.triggerType, steps: draft.steps });
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const definition = await getDefinition(client, scope, id);
        if (!definition) throw notFound();
        let version = await latestVersion(client, scope, id);
        if (!version) throw conflict('The workflow has no version.');
        if (version.state === 'published') {
          version = await insertVersion(client, scope, {
            id: randomUUID(),
            definitionId: id,
            triggerType: trigger.triggerType,
            triggerConfig: trigger.triggerConfig,
            createdBy: actorId,
          });
        } else {
          const updated = await updateVersionConfig(client, scope, version.id, trigger);
          if (!updated) throw conflict('The draft version could not be updated.');
          version = updated;
        }
        await deleteSteps(client, scope, version.id);
        const steps: StepRow[] = [];
        for (const [position, step] of draft.steps.entries()) {
          steps.push(
            await insertStep(client, scope, {
              id: randomUUID(),
              versionId: version.id,
              stepKey: step.stepKey,
              position,
              stepType: step.stepType,
              actionKey: step.actionKey ?? null,
              config: step.config ?? {},
              condition: step.condition ?? null,
            }),
          );
        }
        await this.audit(
          client,
          ctx,
          actorId,
          'workflow.draft.saved',
          'workflow_version',
          version.id,
          reference,
          {
            definitionId: id,
            version: version.version,
            steps: steps.length,
          },
        );
        return { version, steps };
      },
    );
  }

  async publish(ctx: WorkflowContext, id: string, versionId: string): Promise<VersionRow> {
    const reference = await this.authorize(ctx, 'workflow.publish', 'workflow_version');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const version = await getVersion(client, scope, versionId);
        if (!version || version.definition_id !== id) throw notFound();
        if (version.state !== 'draft') throw conflict('Only a draft version can be published.');
        const steps = await listSteps(client, scope, versionId);
        validateDraftSteps({
          triggerType: version.trigger_type,
          steps: steps.map((step) => ({
            stepKey: step.step_key,
            stepType: step.step_type,
            actionKey: step.action_key ?? undefined,
            config: step.config,
            condition: step.condition ?? undefined,
          })),
        });
        const checksum = definitionChecksum(
          version.trigger_type,
          version.trigger_config,
          steps.map(stepToRecord),
        );
        const published = await publishVersion(client, scope, versionId, checksum, actorId);
        if (!published) throw conflict('The version was published concurrently.');
        if (published.trigger_type === 'schedule') {
          await upsertSchedule(client, scope, {
            definitionId: id,
            versionId: published.id,
            cronExpression: String(published.trigger_config.cron ?? ''),
            nextRunAt: nextCronRun(String(published.trigger_config.cron ?? ''), new Date()),
          });
        }
        await this.audit(
          client,
          ctx,
          actorId,
          'workflow.published',
          'workflow_version',
          versionId,
          reference,
          {
            definitionId: id,
            version: published.version,
            checksum,
          },
        );
        return published;
      },
    );
  }

  async setEnabled(ctx: WorkflowContext, id: string, enabled: boolean): Promise<DefinitionRow> {
    const reference = await this.authorize(ctx, 'workflow.publish', 'workflow_definition');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const updated = await setDefinitionEnabled(client, scope, id, enabled);
        if (!updated) throw notFound();
        await this.audit(
          client,
          ctx,
          actorId,
          enabled ? 'workflow.enabled' : 'workflow.disabled',
          'workflow_definition',
          id,
          reference,
          {},
        );
        return updated;
      },
    );
  }

  async listActions(ctx: WorkflowContext) {
    await this.authorize(ctx, 'workflow.read', 'workflow_action');
    return listWorkflowActions().map((action) => ({
      key: action.key,
      version: action.version,
      description: action.description,
      requiredAction: action.requiredAction,
      riskTier: action.riskTier,
      approvalRequired: action.approvalRequired,
      idempotent: action.idempotent,
    }));
  }

  // -------------------------------------------------------------------------
  // Execution
  // -------------------------------------------------------------------------

  async runManual(
    ctx: WorkflowContext,
    id: string,
    input: { parameters?: Record<string, unknown> | undefined; idempotencyKey: string },
  ): Promise<Record<string, unknown>> {
    const reference = await this.authorize(ctx, 'workflow.execute', 'workflow_instance');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    const instance = await this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const definition = await getDefinition(client, scope, id);
        if (!definition) throw notFound();
        if (!definition.enabled) throw conflict('Workflow is disabled.');
        const version = await latestPublishedVersion(client, scope, id);
        if (!version) throw conflict('Workflow has no published version.');
        const created = await insertInstance(client, scope, {
          id: randomUUID(),
          definitionId: id,
          versionId: version.id,
          triggerType: 'manual',
          triggerEventId: `manual:${input.idempotencyKey}`,
          triggerPayload: { parameters: input.parameters ?? {} },
          requestedBy: actorId,
          correlationId: ctx.correlationId,
          idempotencyKey: `manual:${id}:${input.idempotencyKey}`,
          chainDepth: 0,
        });
        if (!created) {
          const existing = await getInstanceByKey(
            client,
            scope,
            `manual:${id}:${input.idempotencyKey}`,
          );
          if (!existing) throw conflict('Execution idempotency conflict.');
          return existing;
        }
        await appendInstanceEvent(client, scope, created.id, {
          eventType: 'instance.started',
          fromStatus: null,
          toStatus: 'created',
          actorId,
          detail: { triggerType: 'manual', version: version.version },
        });
        await this.audit(
          client,
          ctx,
          actorId,
          'workflow.instance.started',
          'workflow_instance',
          created.id,
          reference,
          {
            definitionId: id,
            version: version.version,
            triggerType: 'manual',
          },
        );
        return created;
      },
    );
    const finished = await this.engine.runInstance(scope, instance.id, ctx.correlationId);
    return this.executionDetail(ctx, finished.id);
  }

  async listExecutions(ctx: WorkflowContext): Promise<InstanceRow[]> {
    await this.authorize(ctx, 'workflow.read', 'workflow_instance');
    const scope = this.scope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, ctx.principal?.userId ?? ''),
      (client) => listInstances(client, scope, 100),
    );
  }

  private async executionDetail(
    ctx: WorkflowContext,
    id: string,
  ): Promise<Record<string, unknown>> {
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    const base = await this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const instance = await getInstance(client, scope, id);
        if (!instance) throw notFound();
        const version = await getVersion(client, scope, instance.version_id);
        const definition = await getDefinition(client, scope, instance.definition_id);
        if (!version || !definition) throw notFound();
        return {
          instance,
          version,
          definition,
          steps: await listSteps(client, scope, instance.version_id),
          stepRuns: await listStepRuns(client, scope, id),
          events: await listInstanceEvents(client, scope, id),
        };
      },
    );
    const approvalIds = [
      ...new Set(
        base.stepRuns.map((run) => run.approval_id).filter((v): v is string => Boolean(v)),
      ),
    ];
    const approvals: Record<string, unknown>[] = [];
    for (const approvalId of approvalIds) {
      try {
        approvals.push(
          (await this.durable.getApproval(
            { principal: ctx.principal, scope, correlationId: ctx.correlationId },
            approvalId,
          )) as unknown as Record<string, unknown>,
        );
      } catch {
        // A denied or missing approval is simply not exposed.
      }
    }
    return { ...base, approvals };
  }

  async getExecution(ctx: WorkflowContext, id: string): Promise<Record<string, unknown>> {
    await this.authorize(ctx, 'workflow.read', 'workflow_instance');
    return this.executionDetail(ctx, id);
  }

  async cancelInstance(ctx: WorkflowContext, id: string): Promise<InstanceRow> {
    const reference = await this.authorize(ctx, 'workflow.cancel', 'workflow_instance');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    await this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const instance = await getInstance(client, scope, id);
        if (!instance) throw notFound();
        if (['completed', 'cancelled', 'failed', 'dead_letter'].includes(instance.status)) {
          throw conflict('The workflow execution is already terminal.');
        }
        const updated = await client.query(
          `UPDATE workflow_instance SET cancel_requested_at = COALESCE(cancel_requested_at, now()),
           status = CASE WHEN status IN ('created','retrying','waiting') THEN 'cancel_requested' ELSE status END,
           updated_at = now()
         WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
          [scope.organizationId, scope.workspaceId, id],
        );
        void updated;
        await appendInstanceEvent(client, scope, id, {
          eventType: 'cancellation.requested',
          fromStatus: instance.status,
          toStatus: 'cancel_requested',
          actorId,
          detail: {},
        });
        await this.audit(
          client,
          ctx,
          actorId,
          'workflow.cancellation.requested',
          'workflow_instance',
          id,
          reference,
          {
            requesterId: instance.requested_by,
          },
        );
      },
    );
    return this.engine.runInstance(scope, id, ctx.correlationId);
  }

  async replayInstance(
    ctx: WorkflowContext,
    id: string,
    input: { idempotencyKey: string; reason: string },
  ): Promise<Record<string, unknown>> {
    const reference = await this.authorize(ctx, 'workflow.replay', 'workflow_instance');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    const created = await this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const original = await getInstance(client, scope, id);
        if (!original) throw notFound();
        if (original.status === 'unresolved') {
          throw conflict('Reconcile the unresolved outcome before replay.');
        }
        if (!['failed', 'dead_letter'].includes(original.status)) {
          throw conflict('Only failed or dead-letter executions can be replayed.');
        }
        const instance = await insertInstance(client, scope, {
          id: randomUUID(),
          definitionId: original.definition_id,
          versionId: original.version_id,
          triggerType: 'manual',
          triggerEventId: `replay:${original.id}:${input.idempotencyKey}`,
          triggerPayload: original.trigger_payload,
          requestedBy: actorId,
          correlationId: ctx.correlationId,
          idempotencyKey: `replay:${original.id}:${input.idempotencyKey}`,
          chainDepth: original.chain_depth,
          replayedFromId: original.id,
        });
        if (!instance) {
          const existing = await getInstanceByKey(
            client,
            scope,
            `replay:${original.id}:${input.idempotencyKey}`,
          );
          if (existing) return existing;
          throw conflict('Replay idempotency conflict.');
        }
        await appendInstanceEvent(client, scope, instance.id, {
          eventType: 'instance.replayed',
          fromStatus: null,
          toStatus: 'created',
          actorId,
          detail: { originalInstanceId: original.id, reason: input.reason },
        });
        await this.audit(
          client,
          ctx,
          actorId,
          'workflow.instance.replayed',
          'workflow_instance',
          instance.id,
          reference,
          {
            originalInstanceId: original.id,
            reason: input.reason,
            versionId: original.version_id,
          },
        );
        return instance;
      },
    );
    await this.engine.runInstance(scope, created.id, ctx.correlationId);
    return this.executionDetail(ctx, created.id);
  }

  async reconcileInstance(
    ctx: WorkflowContext,
    id: string,
    input: {
      resolution: 'confirmed' | 'not_performed';
      externalKey?: string | undefined;
      detail: Record<string, unknown>;
    },
  ): Promise<InstanceRow> {
    const reference = await this.authorize(ctx, 'workflow.replay', 'workflow_instance');
    const scope = this.scope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    return this.database.withTenant(
      scope.organizationId,
      this.clientContext(ctx, actorId),
      async (client) => {
        const instance = await getInstance(client, scope, id);
        if (!instance) throw notFound();
        if (instance.status !== 'unresolved')
          throw conflict('Only an unresolved execution can be reconciled.');
        const result = await client.query<InstanceRow>(
          `UPDATE workflow_instance SET status = 'failed', failure_class = 'permanent',
           outcome = $4::jsonb, updated_at = now(), completed_at = now()
         WHERE organization_id = $1 AND workspace_id = $2 AND id = $3 AND status = 'unresolved'
         RETURNING *`,
          [
            scope.organizationId,
            scope.workspaceId,
            id,
            JSON.stringify({
              reason: 'reconciled',
              resolution: input.resolution,
              externalKey: input.externalKey ?? null,
              detail: input.detail,
            }),
          ],
        );
        const row = result.rows[0];
        if (!row) throw conflict('The execution changed concurrently.');
        await appendInstanceEvent(client, scope, id, {
          eventType: 'instance.reconciled',
          fromStatus: 'unresolved',
          toStatus: 'failed',
          actorId,
          detail: { resolution: input.resolution, externalKey: input.externalKey ?? null },
        });
        await this.audit(
          client,
          ctx,
          actorId,
          'workflow.instance.reconciled',
          'workflow_instance',
          id,
          reference,
          {
            resolution: input.resolution,
            externalKey: input.externalKey ?? null,
          },
        );
        return row;
      },
    );
  }

  // -------------------------------------------------------------------------
  // Trigger intake
  // -------------------------------------------------------------------------

  /** Internal worker operation: deliver durable platform events to workflows. */
  async dispatchTriggers(scope: Scope, correlationId: string): Promise<InstanceRow[]> {
    await this.gateway.authorizeSystem(
      WORKER_PRINCIPAL_ID,
      'workflow.manage',
      scope,
      correlationId,
    );
    const created = await this.database.withTenant(
      scope.organizationId,
      { actorId: WORKER_PRINCIPAL_ID, correlationId, ...scope },
      async (client) => {
        const events = await claimOutbox(
          client,
          'workflow-trigger-relay',
          120,
          100,
          TRIGGER_EVENT_TYPES,
        );
        const instances: InstanceRow[] = [];
        for (const event of events) {
          instances.push(...(await this.deliverEvent(client, scope, event, correlationId)));
          await markOutboxPublished(client, event.id, event.lease_token ?? '');
        }
        return instances;
      },
    );
    for (const instance of created) {
      await this.engine.runInstance(scope, instance.id, correlationId);
    }
    return created;
  }

  private async deliverEvent(
    client: Queryable,
    scope: Scope,
    event: OutboxRow,
    correlationId: string,
  ): Promise<InstanceRow[]> {
    const definitions = await listPublishedDefinitions(client, scope);
    const created: InstanceRow[] = [];
    const payload = event.payload ?? {};
    for (const definition of definitions) {
      // A trigger never fires retroactively for events that predate the
      // published version that declares it.
      if (definition.published_at && event.created_at < definition.published_at) continue;
      if (!this.matchesTrigger(definition.trigger_type, definition.trigger_config, event)) continue;
      let chainDepth = 0;
      if (typeof payload.sourceInstanceId === 'string' && isUuid(payload.sourceInstanceId)) {
        const source = await getInstance(client, scope, payload.sourceInstanceId);
        chainDepth = (source?.chain_depth ?? 0) + 1;
      }
      if (chainDepth > MAX_CHAIN_DEPTH) continue;
      const requestedBy =
        typeof payload.actorId === 'string' && isUuid(payload.actorId)
          ? payload.actorId
          : (definition.published_by ?? definition.created_by);
      const instance = await insertInstance(client, scope, {
        id: randomUUID(),
        definitionId: definition.id,
        versionId: definition.version_id,
        triggerType: definition.trigger_type,
        triggerEventId: event.event_id,
        triggerPayload: {
          eventType: event.event_type,
          ...(typeof payload.recordId === 'string' ? { recordId: payload.recordId } : {}),
          ...(typeof payload.recordType === 'string' ? { recordType: payload.recordType } : {}),
          ...(typeof payload.parameters === 'object' && payload.parameters
            ? { parameters: payload.parameters }
            : {}),
        },
        requestedBy,
        correlationId,
        idempotencyKey: `trigger:${definition.id}:${event.event_id}`,
        chainDepth,
      });
      if (!instance) continue;
      await appendInstanceEvent(client, scope, instance.id, {
        eventType: 'instance.started',
        fromStatus: null,
        toStatus: 'created',
        actorId: WORKER_PRINCIPAL_ID,
        detail: {
          triggerType: definition.trigger_type,
          eventType: event.event_type,
          version: definition.version,
        },
      });
      await appendAudit(client, {
        ...scope,
        actorUserId: WORKER_PRINCIPAL_ID,
        action: 'workflow.instance.started',
        resourceType: 'workflow_instance',
        resourceId: instance.id,
        correlationId,
        detail: {
          definitionId: definition.id,
          version: definition.version,
          triggerType: definition.trigger_type,
          eventType: event.event_type,
          requesterId: requestedBy,
        },
      });
      created.push(instance);
    }
    return created;
  }

  private matchesTrigger(
    triggerType: string,
    config: Record<string, unknown>,
    event: OutboxRow,
  ): boolean {
    if (triggerType === 'record_event') {
      if (!event.event_type.startsWith('crm.record.')) return false;
      const eventName = event.event_type === 'crm.record.created' ? 'created' : 'updated';
      if (config.event !== undefined && config.event !== eventName) return false;
      if (
        config.recordType !== undefined &&
        event.payload.recordType !== undefined &&
        config.recordType !== event.payload.recordType
      ) {
        return false;
      }
      return true;
    }
    if (triggerType === 'internal_event') {
      if (!event.event_type.startsWith(INTERNAL_EVENT_PREFIX)) return false;
      const name = event.event_type.slice(INTERNAL_EVENT_PREFIX.length);
      return config.event === undefined || config.event === name;
    }
    return false;
  }

  /** Internal worker operation: materialise due schedule occurrences. */
  async dispatchSchedules(scope: Scope, correlationId: string): Promise<InstanceRow[]> {
    await this.gateway.authorizeSystem(
      WORKER_PRINCIPAL_ID,
      'workflow.manage',
      scope,
      correlationId,
    );
    const created = await this.database.withTenant(
      scope.organizationId,
      { actorId: WORKER_PRINCIPAL_ID, correlationId, ...scope },
      async (client) => {
        const due = await listDueSchedules(client, scope, 20);
        const instances: InstanceRow[] = [];
        for (const schedule of due) {
          const definition = await getDefinition(client, scope, schedule.definition_id);
          const version = await getVersion(client, scope, schedule.version_id);
          const eventId = `schedule:${schedule.id}:${schedule.next_run_at.toISOString()}`;
          if (definition && version) {
            const instance = await insertInstance(client, scope, {
              id: randomUUID(),
              definitionId: definition.id,
              versionId: version.id,
              triggerType: 'schedule',
              triggerEventId: eventId,
              triggerPayload: { scheduledFor: schedule.next_run_at.toISOString() },
              requestedBy: version.published_by ?? definition.created_by,
              correlationId,
              idempotencyKey: `trigger:${definition.id}:${eventId}`,
              chainDepth: 0,
            });
            if (instance) {
              await appendInstanceEvent(client, scope, instance.id, {
                eventType: 'instance.started',
                fromStatus: null,
                toStatus: 'created',
                actorId: WORKER_PRINCIPAL_ID,
                detail: {
                  triggerType: 'schedule',
                  scheduledFor: schedule.next_run_at.toISOString(),
                },
              });
              await appendAudit(client, {
                ...scope,
                actorUserId: WORKER_PRINCIPAL_ID,
                action: 'workflow.instance.started',
                resourceType: 'workflow_instance',
                resourceId: instance.id,
                correlationId,
                detail: { definitionId: definition.id, triggerType: 'schedule' },
              });
              instances.push(instance);
            }
          }
          const next = nextCronRun(schedule.cron_expression, schedule.next_run_at);
          await advanceSchedule(client, scope, schedule.id, next);
        }
        return instances;
      },
    );
    for (const instance of created) {
      await this.engine.runInstance(scope, instance.id, correlationId);
    }
    return created;
  }

  async runInstance(scope: Scope, instanceId: string, correlationId: string): Promise<InstanceRow> {
    return this.engine.runInstance(scope, instanceId, correlationId);
  }

  async processDue(scope: Scope, correlationId: string): Promise<InstanceRow | null> {
    return this.engine.processDue(scope, correlationId);
  }

  async recoverExpired(scope: Scope, correlationId: string): Promise<InstanceRow[]> {
    return this.engine.recoverExpired(scope, correlationId);
  }

  /** Human action: admit the exact approved operation and continue the same instance. */
  async resumeExecution(
    ctx: WorkflowContext,
    instanceId: string,
  ): Promise<Record<string, unknown>> {
    await this.authorize(ctx, 'workflow.execute', 'workflow_instance');
    const scope = this.scope(ctx);
    await this.engine.resumeApproval(scope, instanceId, ctx.correlationId);
    return this.executionDetail(ctx, instanceId);
  }

  async resumeApproval(
    scope: Scope,
    instanceId: string,
    correlationId: string,
  ): Promise<InstanceRow> {
    return this.engine.resumeApproval(scope, instanceId, correlationId);
  }
}

export const workflowSchemas = {
  condition: conditionSchema,
  triggerType: z.enum(['manual', 'record_event', 'schedule', 'internal_event']),
};
