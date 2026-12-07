import { listRuns as listAgentRuns } from '../agent/repository.js';
import { appendAudit } from '../authorization/audit.js';
import { listInstances as listWorkflowInstances } from '../workflow/repository.js';
import type { Scope, TrustGateway } from '../authorization/gateway.js';
import { getRecord } from '../crm/repository.js';
import type { Database } from '../db/database.js';
import { forbidden, notFound, unprocessable } from '../http/errors.js';
import type { Principal } from '../identity/principal.js';
import { activeOrganizationRole } from '../tenancy/repository.js';
import {
  completeTask,
  getTask,
  insertActivity,
  insertTask,
  latestActivities,
  listActivities,
  listTasks,
  pipelineCounts,
  taskCounts,
  updateTask,
  type ActivityRow,
  type ActivityType,
  type TaskQuery,
  type TaskRow,
  type TenantScope,
} from './repository.js';

interface Context {
  principal: Principal;
  scope: Scope;
  correlationId: string;
}

function scoped(ctx: Context): TenantScope {
  if (!ctx.scope.organizationId || !ctx.scope.workspaceId) throw forbidden(ctx.correlationId);
  return { organizationId: ctx.scope.organizationId, workspaceId: ctx.scope.workspaceId };
}

function clientContext(ctx: Context) {
  return { actorId: ctx.principal.userId, correlationId: ctx.correlationId, ...scoped(ctx) };
}

async function authorize(
  gateway: TrustGateway,
  ctx: Context,
  action: 'work.read' | 'work.create' | 'work.update' | 'dashboard.read',
  resource: string,
): Promise<string> {
  const decision = await gateway.authorize(
    ctx.principal,
    ctx.scope,
    action,
    resource,
    ctx.correlationId,
  );
  return decision.reference;
}

async function audit(
  client: Parameters<typeof appendAudit>[0],
  ctx: Context,
  action: string,
  resourceId: string,
  decisionReference: string,
  detail: Record<string, unknown>,
): Promise<void> {
  await appendAudit(client, {
    ...scoped(ctx),
    actorUserId: ctx.principal.userId,
    action,
    resourceType: action.startsWith('work.task') ? 'wm_task' : 'wm_activity',
    resourceId,
    correlationId: ctx.correlationId,
    decisionReference,
    detail,
  });
}

async function validateAssignee(
  client: Parameters<typeof activeOrganizationRole>[0],
  ctx: Context,
  userId: string | undefined,
): Promise<void> {
  if (!userId) return;
  const role = await activeOrganizationRole(client, scoped(ctx).organizationId, userId);
  if (!role) throw unprocessable('Assignee is not an active organisation member.');
}

async function validateRelatedRecord(
  client: Parameters<typeof getRecord>[0],
  ctx: Context,
  recordId: string | undefined,
): Promise<void> {
  if (!recordId) return;
  const record = await getRecord(client, scoped(ctx), recordId);
  if (!record) throw notFound();
}

export class WorkService {
  constructor(
    private readonly database: Database,
    private readonly gateway: TrustGateway,
  ) {}

  async createTask(
    ctx: Context,
    input: {
      title: string;
      description?: string | undefined;
      assigneeUserId?: string | undefined;
      dueDate?: string | undefined;
      relatedRecordId?: string | undefined;
    },
  ): Promise<TaskRow> {
    if (
      input.relatedRecordId &&
      !(await this.gateway.can(ctx.principal, ctx.scope, 'crm.read', ctx.correlationId))
    ) {
      throw forbidden(ctx.correlationId);
    }
    const reference = await authorize(this.gateway, ctx, 'work.create', 'wm_task');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      await validateAssignee(client, ctx, input.assigneeUserId);
      await validateRelatedRecord(client, ctx, input.relatedRecordId);
      const task = await insertTask(client, {
        ...scope,
        ...input,
        createdBy: ctx.principal.userId,
      });
      await audit(client, ctx, 'work.task.created', task.id, reference, { title: task.title });
      return task;
    });
  }

  async getTask(ctx: Context, id: string): Promise<TaskRow> {
    await authorize(this.gateway, ctx, 'work.read', 'wm_task');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const task = await getTask(client, scope, id);
      if (!task) throw notFound();
      return task;
    });
  }

  async listTasks(ctx: Context, query: TaskQuery): Promise<{ tasks: TaskRow[]; total: number }> {
    await authorize(this.gateway, ctx, 'work.read', 'wm_task');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), (client) =>
      listTasks(client, scope, query),
    );
  }

  async updateTask(
    ctx: Context,
    id: string,
    patch: Parameters<typeof updateTask>[3],
  ): Promise<TaskRow> {
    if (
      patch.relatedRecordId &&
      !(await this.gateway.can(ctx.principal, ctx.scope, 'crm.read', ctx.correlationId))
    ) {
      throw forbidden(ctx.correlationId);
    }
    const reference = await authorize(this.gateway, ctx, 'work.update', 'wm_task');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const existing = await getTask(client, scope, id);
      if (!existing) throw notFound();
      await validateAssignee(client, ctx, patch.assigneeUserId);
      await validateRelatedRecord(client, ctx, patch.relatedRecordId);
      const updated = await updateTask(client, scope, id, patch);
      if (!updated) throw notFound();
      await audit(client, ctx, 'work.task.updated', id, reference, { fields: Object.keys(patch) });
      return updated;
    });
  }

  async completeTask(ctx: Context, id: string): Promise<TaskRow> {
    const reference = await authorize(this.gateway, ctx, 'work.update', 'wm_task');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const existing = await getTask(client, scope, id);
      if (!existing) throw notFound();
      if (existing.status === 'completed') return existing;
      const completed = await completeTask(client, scope, id);
      if (!completed) throw notFound();
      await audit(client, ctx, 'work.task.completed', id, reference, {});
      return completed;
    });
  }

  async createActivity(
    ctx: Context,
    input: { activityType: ActivityType; summary: string; relatedRecordId?: string | undefined },
  ): Promise<ActivityRow> {
    if (
      input.relatedRecordId &&
      !(await this.gateway.can(ctx.principal, ctx.scope, 'crm.read', ctx.correlationId))
    ) {
      throw forbidden(ctx.correlationId);
    }
    const reference = await authorize(this.gateway, ctx, 'work.create', 'wm_activity');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      await validateRelatedRecord(client, ctx, input.relatedRecordId);
      const activity = await insertActivity(client, {
        ...scope,
        ...input,
        actorUserId: ctx.principal.userId,
      });
      await audit(client, ctx, 'work.activity.recorded', activity.id, reference, {
        activityType: activity.activity_type,
      });
      return activity;
    });
  }

  async listActivities(
    ctx: Context,
    options: { relatedRecordId?: string | undefined; limit: number },
  ): Promise<ActivityRow[]> {
    await authorize(this.gateway, ctx, 'work.read', 'wm_activity');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), (client) =>
      listActivities(client, scope, options),
    );
  }

  async dashboard(ctx: Context): Promise<Record<string, unknown>> {
    await authorize(this.gateway, ctx, 'dashboard.read', 'dashboard');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const pipelineAllowed = await this.gateway.can(
        ctx.principal,
        ctx.scope,
        'crm.read',
        ctx.correlationId,
      );
      const workAllowed = await this.gateway.can(
        ctx.principal,
        ctx.scope,
        'work.read',
        ctx.correlationId,
      );
      const pipeline = pipelineAllowed
        ? { available: true, denied: false, stages: await pipelineCounts(client, scope) }
        : { available: false, denied: true, stages: [] };
      const tasks = workAllowed
        ? { available: true, denied: false, ...(await taskCounts(client, scope)) }
        : { available: false, denied: true, open: 0, overdue: 0 };
      const activities = workAllowed
        ? { available: true, denied: false, items: await latestActivities(client, scope, 10) }
        : { available: false, denied: true, items: [] };
      const agentAllowed = await this.gateway.can(
        ctx.principal,
        ctx.scope,
        'agent.run.read',
        ctx.correlationId,
      );
      const workflowAllowed = await this.gateway.can(
        ctx.principal,
        ctx.scope,
        'workflow.read',
        ctx.correlationId,
      );
      const agentRuns = agentAllowed ? await listAgentRuns(client, scope) : [];
      const workflowRuns = workflowAllowed ? await listWorkflowInstances(client, scope, 20) : [];
      const executions =
        agentAllowed || workflowAllowed
          ? {
              available: true,
              denied: false,
              executions: [
                ...agentRuns.map((run) => ({
                  id: run.id,
                  source: 'agent' as const,
                  status: run.status,
                  label: 'Agent run',
                  requestedBy: run.requested_by,
                  createdAt: run.created_at.toISOString(),
                })),
                ...workflowRuns.map((run) => ({
                  id: run.id,
                  source: 'workflow' as const,
                  status: run.status,
                  label: 'Workflow',
                  requestedBy: run.requested_by,
                  createdAt: run.created_at.toISOString(),
                })),
              ]
                .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
                .slice(0, 10),
            }
          : { available: false, denied: true, executions: [] };
      return { pipeline, tasks, activities, executions };
    });
  }
}
