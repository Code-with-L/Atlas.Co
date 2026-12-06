import type { TrustGateway, Scope as GatewayScope } from '../authorization/gateway.js';
import type { Principal } from '../identity/principal.js';
import type { CrmService } from '../crm/service.js';
import type { WorkService } from '../work/service.js';

export interface ContextScope {
  organizationId: string;
  workspaceId: string;
}

export interface PermissionFilteredContext {
  scope: ContextScope;
  records: Array<{ id: string; name: string; type: string }>;
  tasks: Array<{ id: string; title: string; status: string }>;
  activities: Array<{ id: string; activityType: string; summary: string }>;
  denied: string[];
  references: string[];
}

interface Deps {
  crm: CrmService | undefined;
  work: WorkService | undefined;
  gateway: TrustGateway;
}

/**
 * Context is assembled from the existing business services with the requesting
 * human's permissions, then reduced to non-sensitive references. Retrieved
 * values are untrusted data and can never alter tools, policy or scope.
 */
export class ContextAssembler {
  constructor(private readonly deps: Deps) {}

  async assemble(
    principal: Principal,
    agentPrincipal: Principal,
    scope: ContextScope,
    correlationId: string,
  ): Promise<PermissionFilteredContext> {
    const gatewayScope: GatewayScope = scope;
    const ctx = { principal, scope, correlationId };
    const denied: string[] = [];
    const result: PermissionFilteredContext = {
      scope,
      records: [],
      tasks: [],
      activities: [],
      denied,
      references: [],
    };

    const agentCanReadCrm = await this.deps.gateway.can(
      agentPrincipal,
      gatewayScope,
      'crm.read',
      correlationId,
    );
    if (this.deps.crm && agentCanReadCrm) {
      try {
        const page = await this.deps.crm.listRecords(ctx, { limit: 20, offset: 0, sort: 'name' });
        result.records = page.records.map((record) => ({
          id: record.id,
          name: record.name,
          type: record.record_type,
        }));
      } catch {
        denied.push('crm.read');
      }
    } else {
      denied.push('crm.read');
    }

    const agentCanReadWork = await this.deps.gateway.can(
      agentPrincipal,
      gatewayScope,
      'work.read',
      correlationId,
    );
    if (this.deps.work && agentCanReadWork) {
      try {
        result.tasks = (
          await this.deps.work.listTasks(ctx, { limit: 20, offset: 0, sort: 'due_date' })
        ).tasks.map((task) => ({ id: task.id, title: task.title, status: task.status }));
        result.activities = (await this.deps.work.listActivities(ctx, { limit: 20 })).map(
          (item) => ({
            id: item.id,
            activityType: item.activity_type,
            summary: item.summary,
          }),
        );
      } catch {
        denied.push('work.read');
      }
    } else {
      denied.push('work.read');
    }

    result.references = [
      ...result.records.map((record) => `crm_record:${record.id}`),
      ...result.tasks.map((task) => `wm_task:${task.id}`),
      ...result.activities.map((activity) => `wm_activity:${activity.id}`),
    ];
    return result;
  }
}
