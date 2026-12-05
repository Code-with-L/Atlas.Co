/**
 * D.5 — Work Management business truth: PD-09 tasks and manually recorded
 * activities. Dashboard is a read model over persisted records in this phase.
 *
 * Due dates are calendar dates. No timezone configuration exists in the
 * approved product authorities; overdue is derived from the server UTC date
 * and this provisional convention is documented in the implementation report.
 */

const TENANT_POLICY = `
  USING (
    organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid
    AND (
      nullif(current_setting('app.workspace_id', true), '') IS NULL
      OR workspace_id = nullif(current_setting('app.workspace_id', true), '')::uuid
    )
  )
  WITH CHECK (
    organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid
    AND (
      nullif(current_setting('app.workspace_id', true), '') IS NULL
      OR workspace_id = nullif(current_setting('app.workspace_id', true), '')::uuid
    )
  )
`;

export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE wm_task (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
      description text CHECK (description IS NULL OR char_length(description) <= 2000),
      assignee_user_id uuid REFERENCES atlas_user(id),
      due_date date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','completed')),
      related_record_id uuid,
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      completed_at timestamptz,
      CONSTRAINT wm_task_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id),
      CONSTRAINT wm_task_related_record_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, related_record_id)
        REFERENCES crm_record (organization_id, workspace_id, id),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX wm_task_status_due_idx ON wm_task (organization_id, workspace_id, status, due_date);
    CREATE INDEX wm_task_assignee_idx ON wm_task (organization_id, workspace_id, assignee_user_id);
    CREATE INDEX wm_task_related_idx ON wm_task (organization_id, workspace_id, related_record_id);
  `);

  pgm.sql(`
    CREATE TABLE wm_activity (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      activity_type text NOT NULL CHECK (activity_type IN ('note','call','meeting','email_logged')),
      summary text NOT NULL CHECK (char_length(summary) BETWEEN 1 AND 500),
      actor_user_id uuid NOT NULL REFERENCES atlas_user(id),
      occurred_at timestamptz NOT NULL DEFAULT now(),
      related_record_id uuid,
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT wm_activity_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id),
      CONSTRAINT wm_activity_related_record_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, related_record_id)
        REFERENCES crm_record (organization_id, workspace_id, id),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX wm_activity_record_time_idx
      ON wm_activity (organization_id, workspace_id, related_record_id, occurred_at DESC, id DESC);
    CREATE INDEX wm_activity_recent_idx
      ON wm_activity (organization_id, workspace_id, occurred_at DESC, id DESC);
  `);

  pgm.sql(`
    ALTER TABLE wm_task ENABLE ROW LEVEL SECURITY;
    ALTER TABLE wm_task FORCE ROW LEVEL SECURITY;
    CREATE POLICY wm_task_tenant_isolation ON wm_task ${TENANT_POLICY};

    ALTER TABLE wm_activity ENABLE ROW LEVEL SECURITY;
    ALTER TABLE wm_activity FORCE ROW LEVEL SECURITY;
    CREATE POLICY wm_activity_tenant_isolation ON wm_activity ${TENANT_POLICY};
  `);

  pgm.sql(`
    GRANT SELECT, INSERT, UPDATE, DELETE ON wm_task TO atlas_app;
    -- Activities are recorded history, not mutable business records and not audit evidence.
    GRANT SELECT, INSERT ON wm_activity TO atlas_app;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS wm_activity;
    DROP TABLE IF EXISTS wm_task;
  `);
};
