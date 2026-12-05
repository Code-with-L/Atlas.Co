import type { Queryable } from '../db/database.js';

export interface TenantScope {
  organizationId: string;
  workspaceId: string;
}

export type TaskStatus = 'open' | 'completed';
export type ActivityType = 'note' | 'call' | 'meeting' | 'email_logged';

export interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  assignee_user_id: string | null;
  due_date: string | null;
  status: TaskStatus;
  related_record_id: string | null;
  created_at: Date;
  updated_at: Date;
  completed_at: Date | null;
  overdue: boolean;
}

export interface ActivityRow {
  id: string;
  activity_type: ActivityType;
  summary: string;
  actor_user_id: string;
  occurred_at: Date;
  related_record_id: string | null;
}

const TASK_COLUMNS = `
  id, title, description, assignee_user_id, due_date, status, related_record_id,
  created_at, updated_at, completed_at,
  (status = 'open' AND due_date < (now() at time zone 'UTC')::date) AS overdue
`;

export interface TaskInput {
  organizationId: string;
  workspaceId: string;
  title: string;
  description?: string | undefined;
  assigneeUserId?: string | undefined;
  dueDate?: string | undefined;
  relatedRecordId?: string | undefined;
  createdBy: string;
}

export async function insertTask(client: Queryable, input: TaskInput): Promise<TaskRow> {
  const result = await client.query<TaskRow>(
    `INSERT INTO wm_task
       (organization_id, workspace_id, title, description, assignee_user_id, due_date,
        related_record_id, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING ${TASK_COLUMNS}`,
    [
      input.organizationId,
      input.workspaceId,
      input.title,
      input.description ?? null,
      input.assigneeUserId ?? null,
      input.dueDate ?? null,
      input.relatedRecordId ?? null,
      input.createdBy,
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Task insert returned no row.');
  return row;
}

export async function getTask(
  client: Queryable,
  scope: TenantScope,
  id: string,
): Promise<TaskRow | null> {
  const result = await client.query<TaskRow>(
    `SELECT ${TASK_COLUMNS} FROM wm_task
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export interface TaskQuery {
  status?: TaskStatus | undefined;
  overdue?: boolean | undefined;
  assigneeUserId?: string | undefined;
  relatedRecordId?: string | undefined;
  limit: number;
  offset: number;
  sort: 'due_date' | 'created_at' | 'title';
}

const SORT_COLUMNS: Record<TaskQuery['sort'], string> = {
  due_date: 'due_date',
  created_at: 'created_at',
  title: 'title',
};

export async function listTasks(
  client: Queryable,
  scope: TenantScope,
  query: TaskQuery,
): Promise<{ tasks: TaskRow[]; total: number }> {
  const conditions = ['organization_id = $1', 'workspace_id = $2'];
  const values: unknown[] = [scope.organizationId, scope.workspaceId];
  if (query.status) {
    values.push(query.status);
    conditions.push(`status = $${values.length}`);
  }
  if (query.overdue !== undefined) {
    conditions.push(
      `(status = 'open' AND due_date < (now() at time zone 'UTC')::date) = $${values.length + 1}`,
    );
    values.push(query.overdue);
  }
  if (query.assigneeUserId) {
    values.push(query.assigneeUserId);
    conditions.push(`assignee_user_id = $${values.length}`);
  }
  if (query.relatedRecordId) {
    values.push(query.relatedRecordId);
    conditions.push(`related_record_id = $${values.length}`);
  }
  const where = conditions.join(' AND ');
  const totalResult = await client.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM wm_task WHERE ${where}`,
    values,
  );
  values.push(query.limit, query.offset);
  const result = await client.query<TaskRow>(
    `SELECT ${TASK_COLUMNS} FROM wm_task WHERE ${where}
     ORDER BY ${SORT_COLUMNS[query.sort]} ASC NULLS LAST, id ASC
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values,
  );
  return { tasks: result.rows, total: Number(totalResult.rows[0]?.count ?? '0') };
}

export type TaskPatch = {
  title?: string | undefined;
  description?: string | undefined;
  assigneeUserId?: string | undefined;
  dueDate?: string | undefined;
  relatedRecordId?: string | undefined;
};

export async function updateTask(
  client: Queryable,
  scope: TenantScope,
  id: string,
  patch: TaskPatch,
): Promise<TaskRow | null> {
  const assignments: string[] = [];
  const values: unknown[] = [];
  const add = (column: string, value: unknown): void => {
    values.push(value);
    assignments.push(`${column} = $${values.length}`);
  };
  if (patch.title !== undefined) add('title', patch.title);
  if (patch.description !== undefined) add('description', patch.description);
  if (patch.assigneeUserId !== undefined) add('assignee_user_id', patch.assigneeUserId);
  if (patch.dueDate !== undefined) add('due_date', patch.dueDate);
  if (patch.relatedRecordId !== undefined) add('related_record_id', patch.relatedRecordId);
  if (assignments.length === 0) return getTask(client, scope, id);
  values.push(scope.organizationId, scope.workspaceId, id);
  const result = await client.query<TaskRow>(
    `UPDATE wm_task SET ${assignments.join(', ')}, updated_at = now()
     WHERE organization_id = $${values.length - 2}
       AND workspace_id = $${values.length - 1} AND id = $${values.length}
     RETURNING ${TASK_COLUMNS}`,
    values,
  );
  return result.rows[0] ?? null;
}

export async function completeTask(
  client: Queryable,
  scope: TenantScope,
  id: string,
): Promise<TaskRow | null> {
  const result = await client.query<TaskRow>(
    `UPDATE wm_task SET status = 'completed', completed_at = now(), updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3
     RETURNING ${TASK_COLUMNS}`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export interface ActivityInput {
  organizationId: string;
  workspaceId: string;
  activityType: ActivityType;
  summary: string;
  actorUserId: string;
  relatedRecordId?: string | undefined;
}

export async function insertActivity(
  client: Queryable,
  input: ActivityInput,
): Promise<ActivityRow> {
  const result = await client.query<ActivityRow>(
    `INSERT INTO wm_activity
       (organization_id, workspace_id, activity_type, summary, actor_user_id, related_record_id, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$5)
     RETURNING id, activity_type, summary, actor_user_id, occurred_at, related_record_id`,
    [
      input.organizationId,
      input.workspaceId,
      input.activityType,
      input.summary,
      input.actorUserId,
      input.relatedRecordId ?? null,
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Activity insert returned no row.');
  return row;
}

export async function listActivities(
  client: Queryable,
  scope: TenantScope,
  options: { relatedRecordId?: string | undefined; limit: number },
): Promise<ActivityRow[]> {
  const conditions = ['organization_id = $1', 'workspace_id = $2'];
  const values: unknown[] = [scope.organizationId, scope.workspaceId];
  if (options.relatedRecordId) {
    values.push(options.relatedRecordId);
    conditions.push(`related_record_id = $${values.length}`);
  }
  values.push(options.limit);
  const result = await client.query<ActivityRow>(
    `SELECT id, activity_type, summary, actor_user_id, occurred_at, related_record_id
     FROM wm_activity WHERE ${conditions.join(' AND ')}
     ORDER BY occurred_at DESC, id DESC LIMIT $${values.length}`,
    values,
  );
  return result.rows;
}

export async function taskCounts(
  client: Queryable,
  scope: TenantScope,
): Promise<{ open: number; overdue: number }> {
  const result = await client.query<{ open: string; overdue: string }>(
    `SELECT
       count(*) FILTER (WHERE status = 'open')::text AS open,
       count(*) FILTER (WHERE status = 'open' AND due_date < (now() at time zone 'UTC')::date)::text AS overdue
     FROM wm_task WHERE organization_id = $1 AND workspace_id = $2`,
    [scope.organizationId, scope.workspaceId],
  );
  return {
    open: Number(result.rows[0]?.open ?? '0'),
    overdue: Number(result.rows[0]?.overdue ?? '0'),
  };
}

export async function pipelineCounts(
  client: Queryable,
  scope: TenantScope,
): Promise<Array<{ stage: string; count: number }>> {
  const result = await client.query<{ stage: string; count: string }>(
    `SELECT ps.name AS stage, count(r.id)::text AS count
     FROM pipeline_stage ps
     LEFT JOIN crm_record r
       ON r.organization_id = ps.organization_id
      AND r.workspace_id = ps.workspace_id
      AND r.record_type = 'opportunity'
      AND r.stage = ps.name
     WHERE ps.organization_id = $1 AND ps.workspace_id = $2
     GROUP BY ps.id, ps.name, ps.position
     ORDER BY ps.position, ps.name`,
    [scope.organizationId, scope.workspaceId],
  );
  return result.rows.map((row) => ({ stage: row.stage, count: Number(row.count) }));
}

export interface LatestActivityRow extends ActivityRow {
  actor_email: string | null;
  related_record_name: string | null;
}

export async function latestActivities(
  client: Queryable,
  scope: TenantScope,
  limit: number,
): Promise<LatestActivityRow[]> {
  const result = await client.query<LatestActivityRow>(
    `SELECT a.id, a.activity_type, a.summary, a.actor_user_id, a.occurred_at,
            a.related_record_id, u.email AS actor_email, r.name AS related_record_name
     FROM wm_activity a
     JOIN atlas_user u ON u.id = a.actor_user_id
     LEFT JOIN crm_record r
       ON r.organization_id = a.organization_id
      AND r.workspace_id = a.workspace_id
      AND r.id = a.related_record_id
     WHERE a.organization_id = $1 AND a.workspace_id = $2
     ORDER BY a.occurred_at DESC, a.id DESC LIMIT $3`,
    [scope.organizationId, scope.workspaceId, limit],
  );
  return result.rows;
}
