import { appendAudit } from '../authorization/audit.js';
import { publishPlatformEvent } from '../events/platform-events.js';
import type { Scope, TrustGateway } from '../authorization/gateway.js';
import type { Database } from '../db/database.js';
import { forbidden, notFound, unprocessable } from '../http/errors.js';
import type { Principal } from '../identity/principal.js';
import {
  addListEntry,
  getCrmList,
  getRecord,
  insertAssociation,
  insertCrmList,
  insertRecord,
  insertStage,
  listAssociations,
  listCrmLists,
  listManagedEntries,
  listRecords,
  listStages,
  queryFilteredRecords,
  removeListEntry,
  updateCrmListFilter,
  updateRecord,
  type CrmListRow,
  type CrmRecordRow,
  type ListKind,
  type RecordQuery,
  type RecordType,
  type RelationshipType,
} from './repository.js';

interface Context {
  principal: Principal;
  scope: Scope;
  correlationId: string;
}

interface UpdatePatch {
  name?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
  company?: string | undefined;
  amount?: number | undefined;
  stage?: string | undefined;
  closeDate?: string | undefined;
  leadStatus?: 'open' | 'converted' | undefined;
}

function toRepositoryPatch(patch: UpdatePatch): Parameters<typeof updateRecord>[3] {
  const repoPatch: Parameters<typeof updateRecord>[3] = {
    name: patch.name,
    email: patch.email,
    phone: patch.phone,
    company: patch.company,
    stage: patch.stage,
    close_date: patch.closeDate,
    lead_status: patch.leadStatus,
  };
  if (patch.amount !== undefined) repoPatch.amount = String(patch.amount);
  return repoPatch;
}

function scoped(ctx: Context): { organizationId: string; workspaceId: string } {
  if (!ctx.scope.organizationId || !ctx.scope.workspaceId) {
    throw forbidden(ctx.correlationId);
  }
  return { organizationId: ctx.scope.organizationId, workspaceId: ctx.scope.workspaceId };
}

function clientContext(ctx: Context) {
  const scope = scoped(ctx);
  return { actorId: ctx.principal.userId, correlationId: ctx.correlationId, ...scope };
}

async function authorize(
  gateway: TrustGateway,
  ctx: Context,
  action: 'crm.read' | 'crm.create' | 'crm.update',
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
  resourceType: string,
  resourceId: string,
  decisionReference: string,
  detail: Record<string, unknown>,
): Promise<void> {
  const scope = scoped(ctx);
  await appendAudit(client, {
    ...scope,
    actorUserId: ctx.principal.userId,
    action,
    resourceType,
    resourceId,
    correlationId: ctx.correlationId,
    decisionReference,
    detail,
  });
}

export class CrmService {
  constructor(
    private readonly database: Database,
    private readonly gateway: TrustGateway,
  ) {}

  async createRecord(
    ctx: Context,
    input: {
      recordType: RecordType;
      name: string;
      email?: string | undefined;
      phone?: string | undefined;
      company?: string | undefined;
      amount?: number | undefined;
      stage?: string | undefined;
      closeDate?: string | undefined;
    },
  ): Promise<CrmRecordRow> {
    const reference = await authorize(this.gateway, ctx, 'crm.create', 'crm_record');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const record = await insertRecord(client, {
        ...scope,
        ...input,
        amount: input.amount === undefined ? undefined : String(input.amount),
        createdBy: ctx.principal.userId,
      });
      await audit(client, ctx, 'crm.record.created', 'crm_record', record.id, reference, {
        recordType: record.record_type,
      });
      // Durable platform event for workflow record-event triggers; commits with
      // the business change through the approved D.6 outbox.
      await publishPlatformEvent(client, scope, {
        eventType: 'crm.record.created',
        eventId: `crm.record.created:${record.id}`,
        aggregateType: 'crm_record',
        aggregateId: record.id,
        payload: {
          recordId: record.id,
          recordType: record.record_type,
          actorId: ctx.principal.userId,
        },
      });
      return record;
    });
  }

  async listRecords(
    ctx: Context,
    query: RecordQuery,
  ): Promise<{ records: CrmRecordRow[]; total: number }> {
    await authorize(this.gateway, ctx, 'crm.read', 'crm_record');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), (client) =>
      listRecords(client, scope, query),
    );
  }

  async getRecord(
    ctx: Context,
    id: string,
  ): Promise<{ record: CrmRecordRow; associations: Awaited<ReturnType<typeof listAssociations>> }> {
    await authorize(this.gateway, ctx, 'crm.read', 'crm_record');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const record = await getRecord(client, scope, id);
      if (!record) throw notFound();
      return { record, associations: await listAssociations(client, scope, id) };
    });
  }

  async updateRecord(ctx: Context, id: string, patch: UpdatePatch): Promise<CrmRecordRow> {
    const reference = await authorize(this.gateway, ctx, 'crm.update', 'crm_record');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const existing = await getRecord(client, scope, id);
      if (!existing) throw notFound();
      const updated = await updateRecord(client, scope, id, toRepositoryPatch(patch));
      if (!updated) throw notFound();
      await audit(client, ctx, 'crm.record.updated', 'crm_record', id, reference, {
        fields: Object.keys(patch),
      });
      await publishPlatformEvent(client, scope, {
        eventType: 'crm.record.updated',
        eventId: `crm.record.updated:${id}:${updated.updated_at.toISOString()}`,
        aggregateType: 'crm_record',
        aggregateId: id,
        payload: {
          recordId: id,
          recordType: updated.record_type,
          actorId: ctx.principal.userId,
        },
      });
      return updated;
    });
  }

  async createAssociation(
    ctx: Context,
    fromId: string,
    input: { targetRecordId: string; relationshipType: RelationshipType; label: string },
  ): Promise<void> {
    const reference = await authorize(this.gateway, ctx, 'crm.update', 'crm_association');
    const scope = scoped(ctx);
    await this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const from = await getRecord(client, scope, fromId);
      const to = await getRecord(client, scope, input.targetRecordId);
      if (!from || !to) throw notFound();
      await insertAssociation(client, {
        ...scope,
        fromRecordId: fromId,
        toRecordId: input.targetRecordId,
        relationshipType: input.relationshipType,
        label: input.label,
        createdBy: ctx.principal.userId,
      });
      await audit(client, ctx, 'crm.association.created', 'crm_association', fromId, reference, {
        targetRecordId: input.targetRecordId,
        relationshipType: input.relationshipType,
        label: input.label,
      });
    });
  }

  async convertLead(ctx: Context, id: string): Promise<CrmRecordRow> {
    const reference = await authorize(this.gateway, ctx, 'crm.update', 'crm_record');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const lead = await getRecord(client, scope, id);
      if (!lead) throw notFound();
      if (lead.record_type !== 'lead') {
        throw unprocessable('Only lead records can be progressed to an opportunity.');
      }
      const opportunity = await insertRecord(client, {
        ...scope,
        recordType: 'opportunity',
        name: lead.name,
        company: lead.company ?? undefined,
        createdBy: ctx.principal.userId,
      });
      await insertAssociation(client, {
        ...scope,
        fromRecordId: lead.id,
        toRecordId: opportunity.id,
        relationshipType: 'lead_to_opportunity',
        label: 'Progressed to opportunity',
        createdBy: ctx.principal.userId,
      });
      await updateRecord(client, scope, lead.id, { lead_status: 'converted' });
      await audit(client, ctx, 'crm.lead.converted', 'crm_record', lead.id, reference, {
        opportunityId: opportunity.id,
      });
      return opportunity;
    });
  }

  async listStages(ctx: Context): Promise<Awaited<ReturnType<typeof listStages>>> {
    await authorize(this.gateway, ctx, 'crm.read', 'pipeline_stage');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), (client) =>
      listStages(client, scope),
    );
  }

  async createStage(ctx: Context, input: { name: string; position: number }) {
    const reference = await authorize(this.gateway, ctx, 'crm.update', 'pipeline_stage');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const stage = await insertStage(
        client,
        scope,
        input.name,
        input.position,
        ctx.principal.userId,
      );
      await audit(
        client,
        ctx,
        'crm.pipeline_stage.created',
        'pipeline_stage',
        stage.id,
        reference,
        {
          name: stage.name,
          position: stage.position,
        },
      );
      return stage;
    });
  }

  async moveStage(ctx: Context, recordId: string, stageId: string): Promise<CrmRecordRow> {
    const reference = await authorize(this.gateway, ctx, 'crm.update', 'crm_record');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const record = await getRecord(client, scope, recordId);
      if (!record) throw notFound();
      if (record.record_type !== 'opportunity') {
        throw unprocessable('Only opportunities have a pipeline stage.');
      }
      const stages = await listStages(client, scope);
      const stage = stages.find((item) => item.id === stageId);
      if (!stage) throw unprocessable('Unknown pipeline stage.');
      const updated = await updateRecord(client, scope, recordId, { stage: stage.name });
      if (!updated) throw notFound();
      await audit(client, ctx, 'crm.opportunity.stage_changed', 'crm_record', recordId, reference, {
        stageId,
        stage: stage.name,
      });
      return updated;
    });
  }

  async listLists(ctx: Context): Promise<CrmListRow[]> {
    await authorize(this.gateway, ctx, 'crm.read', 'crm_list');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), (client) =>
      listCrmLists(client, scope),
    );
  }

  async createList(
    ctx: Context,
    input: { name: string; kind: ListKind; filter?: Record<string, unknown> | undefined },
  ): Promise<CrmListRow> {
    const reference = await authorize(this.gateway, ctx, 'crm.update', 'crm_list');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const list = await insertCrmList(
        client,
        scope,
        input.name,
        input.kind,
        input.filter ?? {},
        ctx.principal.userId,
      );
      await audit(client, ctx, 'crm.list.created', 'crm_list', list.id, reference, {
        kind: list.kind,
      });
      return list;
    });
  }

  async updateListFilter(
    ctx: Context,
    id: string,
    filter: Record<string, unknown>,
  ): Promise<CrmListRow> {
    const reference = await authorize(this.gateway, ctx, 'crm.update', 'crm_list');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const list = await getCrmList(client, scope, id);
      if (!list) throw notFound();
      if (list.kind !== 'filtered') {
        throw unprocessable('Only filtered views have a filter definition.');
      }
      const updated = await updateCrmListFilter(client, scope, id, filter);
      if (!updated) throw notFound();
      await audit(client, ctx, 'crm.list.filter_updated', 'crm_list', id, reference, {});
      return updated;
    });
  }

  async addListEntry(
    ctx: Context,
    listId: string,
    input: { recordId: string; attributes: Record<string, unknown> },
  ): Promise<void> {
    const reference = await authorize(this.gateway, ctx, 'crm.update', 'crm_list_entry');
    const scope = scoped(ctx);
    await this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const list = await getCrmList(client, scope, listId);
      const record = await getRecord(client, scope, input.recordId);
      if (!list || !record) throw notFound();
      if (list.kind !== 'managed') {
        throw unprocessable('Only managed lists have explicit membership.');
      }
      await addListEntry(
        client,
        scope,
        listId,
        input.recordId,
        input.attributes,
        ctx.principal.userId,
      );
      await audit(client, ctx, 'crm.list_entry.added', 'crm_list_entry', listId, reference, {
        recordId: input.recordId,
      });
    });
  }

  async removeListEntry(ctx: Context, listId: string, recordId: string): Promise<void> {
    const reference = await authorize(this.gateway, ctx, 'crm.update', 'crm_list_entry');
    const scope = scoped(ctx);
    await this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const list = await getCrmList(client, scope, listId);
      if (!list) throw notFound();
      if (list.kind !== 'managed') {
        throw unprocessable('Only managed lists have explicit membership.');
      }
      const removed = await removeListEntry(client, scope, listId, recordId);
      if (!removed) throw notFound();
      await audit(client, ctx, 'crm.list_entry.removed', 'crm_list_entry', listId, reference, {
        recordId,
      });
    });
  }

  async getListRecords(
    ctx: Context,
    listId: string,
  ): Promise<{
    list: CrmListRow;
    records: Array<{ record: CrmRecordRow; listOnlyAttributes?: Record<string, unknown> }>;
  }> {
    await authorize(this.gateway, ctx, 'crm.read', 'crm_list');
    const scope = scoped(ctx);
    return this.database.withTenant(scope.organizationId, clientContext(ctx), async (client) => {
      const list = await getCrmList(client, scope, listId);
      if (!list) throw notFound();
      if (list.kind === 'filtered') {
        const filter = list.filter_definition as {
          recordType?: RecordType | undefined;
          stage?: string | undefined;
          search?: string | undefined;
        };
        const records = await queryFilteredRecords(client, scope, filter);
        return { list, records: records.map((record) => ({ record })) };
      }
      const entries = await listManagedEntries(client, scope, listId);
      const records = [];
      for (const entry of entries) {
        const record = await getRecord(client, scope, entry.record_id);
        if (record) records.push({ record, listOnlyAttributes: entry.list_only_attributes });
      }
      return { list, records };
    });
  }
}
