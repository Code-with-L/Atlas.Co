import type { Queryable } from '../db/database.js';

export type RecordType = 'customer' | 'company' | 'lead' | 'opportunity';
export type RelationshipType =
  | 'associated_with'
  | 'customer_to_opportunity'
  | 'lead_to_opportunity'
  | 'contact_for'
  | 'related_to';
export type ListKind = 'managed' | 'filtered';

export interface CrmRecordRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  record_type: RecordType;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  amount: string | null;
  stage: string | null;
  close_date: string | null;
  lead_status: 'open' | 'converted' | null;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface RecordInput {
  organizationId: string;
  workspaceId: string;
  recordType: RecordType;
  name: string;
  email?: string | undefined;
  phone?: string | undefined;
  company?: string | undefined;
  amount?: string | undefined;
  stage?: string | undefined;
  closeDate?: string | undefined;
  leadStatus?: 'open' | 'converted' | undefined;
  createdBy: string;
}

interface TenantScope {
  organizationId: string;
  workspaceId: string;
}

export interface RecordQuery {
  recordType?: RecordType | undefined;
  search?: string | undefined;
  stage?: string | undefined;
  limit: number;
  offset: number;
  sort: 'name' | 'created_at' | 'amount' | 'close_date';
}

const SORT_COLUMNS: Record<RecordQuery['sort'], string> = {
  name: 'name',
  created_at: 'created_at',
  amount: 'amount',
  close_date: 'close_date',
};

export async function insertRecord(client: Queryable, input: RecordInput): Promise<CrmRecordRow> {
  const result = await client.query<CrmRecordRow>(
    `INSERT INTO crm_record (
       organization_id, workspace_id, record_type, name, email, phone, company,
       amount, stage, close_date, lead_status, created_by
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     RETURNING *`,
    [
      input.organizationId,
      input.workspaceId,
      input.recordType,
      input.name,
      input.email ?? null,
      input.phone ?? null,
      input.company ?? null,
      input.amount ?? null,
      input.stage ?? null,
      input.closeDate ?? null,
      input.leadStatus ?? (input.recordType === 'lead' ? 'open' : null),
      input.createdBy,
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('CRM record insert returned no row.');
  return row;
}

export async function getRecord(
  client: Queryable,
  scope: TenantScope,
  id: string,
): Promise<CrmRecordRow | null> {
  const result = await client.query<CrmRecordRow>(
    `SELECT * FROM crm_record WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function listRecords(
  client: Queryable,
  scope: TenantScope,
  query: RecordQuery,
): Promise<{ records: CrmRecordRow[]; total: number }> {
  const conditions = ['organization_id = $1', 'workspace_id = $2'];
  const values: unknown[] = [scope.organizationId, scope.workspaceId];
  if (query.recordType) {
    values.push(query.recordType);
    conditions.push(`record_type = $${values.length}`);
  }
  if (query.search) {
    values.push(`%${query.search}%`);
    conditions.push(`name ilike $${values.length}`);
  }
  if (query.stage) {
    values.push(query.stage);
    conditions.push(`stage = $${values.length}`);
  }
  const where = conditions.join(' AND ');
  const totalResult = await client.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM crm_record WHERE ${where}`,
    values,
  );
  values.push(query.limit, query.offset);
  const result = await client.query<CrmRecordRow>(
    `SELECT * FROM crm_record WHERE ${where}
     ORDER BY ${SORT_COLUMNS[query.sort]} ASC, id ASC LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values,
  );
  return {
    records: result.rows,
    total: Number(totalResult.rows[0]?.count ?? '0'),
  };
}

interface RecordPatch {
  name?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
  company?: string | undefined;
  amount?: string | undefined;
  stage?: string | undefined;
  close_date?: string | undefined;
  lead_status?: 'open' | 'converted' | undefined;
}

const PATCH_COLUMNS: Record<keyof RecordPatch, string> = {
  name: 'name',
  email: 'email',
  phone: 'phone',
  company: 'company',
  amount: 'amount',
  stage: 'stage',
  close_date: 'close_date',
  lead_status: 'lead_status',
};

export async function updateRecord(
  client: Queryable,
  scope: TenantScope,
  id: string,
  patch: RecordPatch,
): Promise<CrmRecordRow | null> {
  const entries = Object.entries(patch).filter(([, value]) => value !== undefined) as Array<
    [keyof RecordPatch, unknown]
  >;
  if (entries.length === 0) return getRecord(client, scope, id);
  const assignments = entries.map(([key], index) => `${PATCH_COLUMNS[key]} = $${index + 1}`);
  const values = entries.map(([, value]) => value);
  values.push(scope.organizationId, scope.workspaceId, id);
  const result = await client.query<CrmRecordRow>(
    `UPDATE crm_record SET ${assignments.join(', ')}, updated_at = now()
     WHERE organization_id = $${values.length - 2}
       AND workspace_id = $${values.length - 1} AND id = $${values.length}
     RETURNING *`,
    values,
  );
  return result.rows[0] ?? null;
}

export interface AssociationInput {
  organizationId: string;
  workspaceId: string;
  fromRecordId: string;
  toRecordId: string;
  relationshipType: RelationshipType;
  label: string;
  createdBy: string;
}

export interface AssociationRow {
  id: string;
  from_record_id: string;
  to_record_id: string;
  relationship_type: RelationshipType;
  label: string;
  created_at: Date;
}

export async function insertAssociation(client: Queryable, input: AssociationInput): Promise<void> {
  await client.query(
    `INSERT INTO crm_association
       (organization_id, workspace_id, from_record_id, to_record_id, relationship_type, label, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [
      input.organizationId,
      input.workspaceId,
      input.fromRecordId,
      input.toRecordId,
      input.relationshipType,
      input.label,
      input.createdBy,
    ],
  );
}

export async function listAssociations(
  client: Queryable,
  scope: TenantScope,
  recordId: string,
): Promise<AssociationRow[]> {
  const result = await client.query<AssociationRow>(
    `SELECT id, from_record_id, to_record_id, relationship_type, label, created_at
     FROM crm_association
     WHERE organization_id = $1 AND workspace_id = $2
       AND (from_record_id = $3 OR to_record_id = $3)
     ORDER BY created_at, id`,
    [scope.organizationId, scope.workspaceId, recordId],
  );
  return result.rows;
}

export interface StageRow {
  id: string;
  name: string;
  position: number;
}

export async function listStages(client: Queryable, scope: TenantScope): Promise<StageRow[]> {
  const result = await client.query<StageRow>(
    `SELECT id, name, position FROM pipeline_stage
     WHERE organization_id = $1 AND workspace_id = $2 ORDER BY position, id`,
    [scope.organizationId, scope.workspaceId],
  );
  return result.rows;
}

export async function insertStage(
  client: Queryable,
  scope: TenantScope,
  name: string,
  position: number,
  createdBy: string,
): Promise<StageRow> {
  const result = await client.query<StageRow>(
    `INSERT INTO pipeline_stage (organization_id, workspace_id, name, position, created_by)
     VALUES ($1,$2,$3,$4,$5) RETURNING id, name, position`,
    [scope.organizationId, scope.workspaceId, name, position, createdBy],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Pipeline stage insert returned no row.');
  return row;
}

export interface CrmListRow {
  id: string;
  name: string;
  kind: ListKind;
  filter_definition: Record<string, unknown>;
}

export async function listCrmLists(client: Queryable, scope: TenantScope): Promise<CrmListRow[]> {
  const result = await client.query<CrmListRow>(
    `SELECT id, name, kind, filter_definition FROM crm_list
     WHERE organization_id = $1 AND workspace_id = $2 ORDER BY name, id`,
    [scope.organizationId, scope.workspaceId],
  );
  return result.rows;
}

export async function getCrmList(
  client: Queryable,
  scope: TenantScope,
  id: string,
): Promise<CrmListRow | null> {
  const result = await client.query<CrmListRow>(
    `SELECT id, name, kind, filter_definition FROM crm_list
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function insertCrmList(
  client: Queryable,
  scope: TenantScope,
  name: string,
  kind: ListKind,
  filterDefinition: Record<string, unknown>,
  createdBy: string,
): Promise<CrmListRow> {
  const result = await client.query<CrmListRow>(
    `INSERT INTO crm_list (organization_id, workspace_id, name, kind, filter_definition, created_by)
     VALUES ($1,$2,$3,$4,$5::jsonb,$6) RETURNING id, name, kind, filter_definition`,
    [
      scope.organizationId,
      scope.workspaceId,
      name,
      kind,
      JSON.stringify(filterDefinition),
      createdBy,
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('CRM list insert returned no row.');
  return row;
}

export async function updateCrmListFilter(
  client: Queryable,
  scope: TenantScope,
  id: string,
  filterDefinition: Record<string, unknown>,
): Promise<CrmListRow | null> {
  const result = await client.query<CrmListRow>(
    `UPDATE crm_list SET filter_definition = $3::jsonb, updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $4
     RETURNING id, name, kind, filter_definition`,
    [scope.organizationId, scope.workspaceId, JSON.stringify(filterDefinition), id],
  );
  return result.rows[0] ?? null;
}

export async function addListEntry(
  client: Queryable,
  scope: TenantScope,
  listId: string,
  recordId: string,
  attributes: Record<string, unknown>,
  addedBy: string,
): Promise<void> {
  await client.query(
    `INSERT INTO crm_list_entry
       (organization_id, workspace_id, list_id, record_id, list_only_attributes, added_by)
     VALUES ($1,$2,$3,$4,$5::jsonb,$6)
     ON CONFLICT (list_id, record_id) DO UPDATE
       SET list_only_attributes = EXCLUDED.list_only_attributes`,
    [
      scope.organizationId,
      scope.workspaceId,
      listId,
      recordId,
      JSON.stringify(attributes),
      addedBy,
    ],
  );
}

export async function removeListEntry(
  client: Queryable,
  scope: TenantScope,
  listId: string,
  recordId: string,
): Promise<boolean> {
  const result = await client.query(
    `DELETE FROM crm_list_entry
     WHERE organization_id = $1 AND workspace_id = $2 AND list_id = $3 AND record_id = $4`,
    [scope.organizationId, scope.workspaceId, listId, recordId],
  );
  return (result.rowCount ?? 0) > 0;
}

export interface ListEntryRow {
  record_id: string;
  list_only_attributes: Record<string, unknown>;
}

export async function listManagedEntries(
  client: Queryable,
  scope: TenantScope,
  listId: string,
): Promise<ListEntryRow[]> {
  const result = await client.query<ListEntryRow>(
    `SELECT record_id, list_only_attributes FROM crm_list_entry
     WHERE organization_id = $1 AND workspace_id = $2 AND list_id = $3
     ORDER BY added_at, record_id`,
    [scope.organizationId, scope.workspaceId, listId],
  );
  return result.rows;
}

export async function queryFilteredRecords(
  client: Queryable,
  scope: TenantScope,
  filter: {
    recordType?: RecordType | undefined;
    stage?: string | undefined;
    search?: string | undefined;
  },
): Promise<CrmRecordRow[]> {
  const conditions = ['organization_id = $1', 'workspace_id = $2'];
  const values: unknown[] = [scope.organizationId, scope.workspaceId];
  if (filter.recordType) {
    values.push(filter.recordType);
    conditions.push(`record_type = $${values.length}`);
  }
  if (filter.stage) {
    values.push(filter.stage);
    conditions.push(`stage = $${values.length}`);
  }
  if (filter.search) {
    values.push(`%${filter.search}%`);
    conditions.push(`name ilike $${values.length}`);
  }
  const result = await client.query<CrmRecordRow>(
    `SELECT * FROM crm_record WHERE ${conditions.join(' AND ')} ORDER BY name, id`,
    values,
  );
  return result.rows;
}
