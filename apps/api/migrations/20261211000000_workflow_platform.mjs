/**
 * D.8 — Workflow platform (capability 11, Basic workflow).
 *
 * Workflow owns definitions, immutable versions, instances, step evidence and
 * operational history. D.6 remains the owner of approvals, exact-operation
 * fingerprints, one-time tokens, generic execution records and reconciliation;
 * this migration only links to those tables. pg-boss owns its own schema.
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
    CREATE TABLE workflow_definition (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
      description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
      enabled boolean NOT NULL DEFAULT true,
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT workflow_definition_tenant_fk
        FOREIGN KEY (organization_id, workspace_id) REFERENCES workspace (organization_id, id),
      UNIQUE (organization_id, workspace_id, name),
      UNIQUE (organization_id, workspace_id, id)
    );
  `);

  pgm.sql(`
    CREATE TABLE workflow_version (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      definition_id uuid NOT NULL,
      version integer NOT NULL CHECK (version > 0),
      state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft','published')),
      trigger_type text NOT NULL CHECK (trigger_type IN ('manual','record_event','schedule','internal_event')),
      trigger_config jsonb NOT NULL DEFAULT '{}'::jsonb,
      checksum text CHECK (checksum IS NULL OR char_length(checksum) = 64),
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      published_by uuid REFERENCES atlas_user(id),
      published_at timestamptz,
      CONSTRAINT workflow_version_tenant_fk
        FOREIGN KEY (organization_id, workspace_id) REFERENCES workspace (organization_id, id),
      CONSTRAINT workflow_version_definition_fk
        FOREIGN KEY (organization_id, workspace_id, definition_id)
        REFERENCES workflow_definition (organization_id, workspace_id, id) ON DELETE CASCADE,
      UNIQUE (definition_id, version),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX workflow_version_definition_idx ON workflow_version (definition_id, version DESC);
  `);

  pgm.sql(`
    CREATE TABLE workflow_step (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      version_id uuid NOT NULL,
      step_key text NOT NULL CHECK (char_length(step_key) BETWEEN 1 AND 80),
      position integer NOT NULL CHECK (position >= 0),
      step_type text NOT NULL CHECK (step_type IN ('action','condition','approval','stop')),
      action_key text,
      config jsonb NOT NULL DEFAULT '{}'::jsonb,
      condition jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT workflow_step_tenant_fk
        FOREIGN KEY (organization_id, workspace_id) REFERENCES workspace (organization_id, id),
      CONSTRAINT workflow_step_version_fk
        FOREIGN KEY (organization_id, workspace_id, version_id)
        REFERENCES workflow_version (organization_id, workspace_id, id) ON DELETE CASCADE,
      CONSTRAINT workflow_step_action_required
        CHECK (step_type NOT IN ('action','approval') OR action_key IS NOT NULL),
      CONSTRAINT workflow_step_condition_required
        CHECK (step_type <> 'condition' OR condition IS NOT NULL),
      UNIQUE (version_id, position),
      UNIQUE (version_id, step_key),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX workflow_step_version_idx ON workflow_step (version_id, position);
  `);

  pgm.sql(`
    CREATE TABLE workflow_instance (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      definition_id uuid NOT NULL,
      version_id uuid NOT NULL,
      trigger_type text NOT NULL CHECK (trigger_type IN ('manual','record_event','schedule','internal_event')),
      trigger_event_id text NOT NULL CHECK (char_length(trigger_event_id) BETWEEN 1 AND 200),
      trigger_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
      requested_by uuid NOT NULL REFERENCES atlas_user(id),
      status text NOT NULL DEFAULT 'created'
        CHECK (status IN (
          'created','running','waiting','retrying','cancel_requested',
          'completed','cancelled','failed','dead_letter','unresolved'
        )),
      current_position integer NOT NULL DEFAULT 0 CHECK (current_position >= 0),
      chain_depth integer NOT NULL DEFAULT 0 CHECK (chain_depth >= 0),
      attempt integer NOT NULL DEFAULT 0 CHECK (attempt >= 0),
      failure_class text CHECK (failure_class IN ('transient','permanent')),
      available_at timestamptz NOT NULL DEFAULT now(),
      cancel_requested_at timestamptz,
      lease_owner text,
      lease_token uuid,
      lease_expires_at timestamptz,
      correlation_id text NOT NULL,
      idempotency_key text NOT NULL CHECK (char_length(idempotency_key) BETWEEN 1 AND 200),
      outcome jsonb,
      replayed_from_id uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      completed_at timestamptz,
      CONSTRAINT workflow_instance_tenant_fk
        FOREIGN KEY (organization_id, workspace_id) REFERENCES workspace (organization_id, id),
      CONSTRAINT workflow_instance_definition_fk
        FOREIGN KEY (organization_id, workspace_id, definition_id)
        REFERENCES workflow_definition (organization_id, workspace_id, id),
      CONSTRAINT workflow_instance_version_fk
        FOREIGN KEY (organization_id, workspace_id, version_id)
        REFERENCES workflow_version (organization_id, workspace_id, id),
      CONSTRAINT workflow_instance_replay_fk
        FOREIGN KEY (organization_id, workspace_id, replayed_from_id)
        REFERENCES workflow_instance (organization_id, workspace_id, id),
      UNIQUE (organization_id, workspace_id, definition_id, trigger_event_id),
      UNIQUE (organization_id, workspace_id, idempotency_key),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX workflow_instance_status_idx ON workflow_instance (organization_id, workspace_id, status, available_at);
    CREATE INDEX workflow_instance_definition_idx ON workflow_instance (definition_id, created_at DESC);
    CREATE INDEX workflow_instance_lease_idx ON workflow_instance (status, lease_expires_at);
  `);

  pgm.sql(`
    CREATE TABLE workflow_step_run (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      instance_id uuid NOT NULL,
      step_key text NOT NULL,
      position integer NOT NULL,
      attempt integer NOT NULL CHECK (attempt > 0),
      status text NOT NULL
        CHECK (status IN (
          'pending','running','waiting_approval','completed','failed',
          'retrying','skipped','cancelled','dead_letter','unknown'
        )),
      actor_id uuid NOT NULL,
      input jsonb,
      output jsonb,
      failure_class text CHECK (failure_class IN ('transient','permanent')),
      error_code text,
      error_message text,
      approval_id uuid,
      d6_execution_id uuid,
      lease_token uuid,
      lease_expires_at timestamptz,
      started_at timestamptz,
      completed_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT workflow_step_run_tenant_fk
        FOREIGN KEY (organization_id, workspace_id) REFERENCES workspace (organization_id, id),
      CONSTRAINT workflow_step_run_instance_fk
        FOREIGN KEY (organization_id, workspace_id, instance_id)
        REFERENCES workflow_instance (organization_id, workspace_id, id) ON DELETE CASCADE,
      CONSTRAINT workflow_step_run_approval_fk
        FOREIGN KEY (organization_id, workspace_id, approval_id)
        REFERENCES wf_approval (organization_id, workspace_id, id),
      CONSTRAINT workflow_step_run_execution_fk
        FOREIGN KEY (organization_id, workspace_id, d6_execution_id)
        REFERENCES wf_execution (organization_id, workspace_id, id),
      UNIQUE (instance_id, step_key, attempt),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX workflow_step_run_instance_idx ON workflow_step_run (instance_id, position, attempt);
    CREATE INDEX workflow_step_run_status_idx ON workflow_step_run (status, lease_expires_at);
  `);

  pgm.sql(`
    CREATE TABLE workflow_instance_event (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL,
      workspace_id uuid NOT NULL,
      instance_id uuid NOT NULL,
      sequence integer NOT NULL CHECK (sequence > 0),
      event_type text NOT NULL CHECK (char_length(event_type) BETWEEN 1 AND 80),
      from_status text,
      to_status text,
      actor_id uuid NOT NULL,
      detail jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT workflow_instance_event_instance_fk
        FOREIGN KEY (organization_id, workspace_id, instance_id)
        REFERENCES workflow_instance (organization_id, workspace_id, id) ON DELETE CASCADE,
      UNIQUE (instance_id, sequence)
    );
    CREATE INDEX workflow_instance_event_instance_idx ON workflow_instance_event (instance_id, sequence);
  `);

  pgm.sql(`
    CREATE TABLE workflow_schedule (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      definition_id uuid NOT NULL,
      version_id uuid NOT NULL,
      cron_expression text NOT NULL CHECK (char_length(cron_expression) BETWEEN 1 AND 120),
      next_run_at timestamptz NOT NULL,
      last_enqueued_at timestamptz,
      enabled boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT workflow_schedule_tenant_fk
        FOREIGN KEY (organization_id, workspace_id) REFERENCES workspace (organization_id, id),
      CONSTRAINT workflow_schedule_definition_fk
        FOREIGN KEY (organization_id, workspace_id, definition_id)
        REFERENCES workflow_definition (organization_id, workspace_id, id) ON DELETE CASCADE,
      CONSTRAINT workflow_schedule_version_fk
        FOREIGN KEY (organization_id, workspace_id, version_id)
        REFERENCES workflow_version (organization_id, workspace_id, id),
      UNIQUE (definition_id)
    );
    CREATE INDEX workflow_schedule_due_idx ON workflow_schedule (enabled, next_run_at);
  `);

  // Published versions and their steps are immutable at the database layer.
  pgm.sql(`
    CREATE FUNCTION workflow_version_immutable() RETURNS trigger AS $$
    BEGIN
      IF TG_OP = 'DELETE' THEN
        IF OLD.state = 'published' THEN
          RAISE EXCEPTION 'Published workflow versions are immutable';
        END IF;
        RETURN OLD;
      END IF;
      IF OLD.state = 'published' THEN
        RAISE EXCEPTION 'Published workflow versions are immutable';
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    CREATE FUNCTION workflow_step_immutable() RETURNS trigger AS $$
    DECLARE
      parent_state text;
      target_version uuid;
      target_org uuid;
      target_ws uuid;
    BEGIN
      IF TG_OP = 'DELETE' THEN
        target_version := OLD.version_id;
        target_org := OLD.organization_id;
        target_ws := OLD.workspace_id;
      ELSE
        target_version := NEW.version_id;
        target_org := NEW.organization_id;
        target_ws := NEW.workspace_id;
      END IF;
      SELECT state INTO parent_state FROM workflow_version
      WHERE organization_id = target_org AND workspace_id = target_ws AND id = target_version;
      IF parent_state = 'published' THEN
        RAISE EXCEPTION 'Steps of a published workflow version are immutable';
      END IF;
      IF TG_OP = 'DELETE' THEN
        RETURN OLD;
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER workflow_version_immutable_trigger
      BEFORE UPDATE OR DELETE ON workflow_version
      FOR EACH ROW EXECUTE FUNCTION workflow_version_immutable();
    CREATE TRIGGER workflow_step_immutable_trigger
      BEFORE INSERT OR UPDATE OR DELETE ON workflow_step
      FOR EACH ROW EXECUTE FUNCTION workflow_step_immutable();
  `);

  pgm.sql(`
    ${[
      'workflow_definition',
      'workflow_version',
      'workflow_step',
      'workflow_instance',
      'workflow_step_run',
      'workflow_instance_event',
      'workflow_schedule',
    ]
      .map(
        (table) => `
          ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;
          ALTER TABLE ${table} FORCE ROW LEVEL SECURITY;
          CREATE POLICY ${table}_tenant_isolation ON ${table} ${TENANT_POLICY};`,
      )
      .join('\n')}
  `);

  pgm.sql(`
    GRANT SELECT, INSERT, UPDATE, DELETE ON
      workflow_definition, workflow_version, workflow_step, workflow_instance,
      workflow_step_run, workflow_schedule TO atlas_app;
    -- Operational history is append-only evidence, not mutable state.
    GRANT SELECT, INSERT ON workflow_instance_event TO atlas_app;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS workflow_schedule;
    DROP TABLE IF EXISTS workflow_instance_event;
    DROP TABLE IF EXISTS workflow_step_run;
    DROP TABLE IF EXISTS workflow_instance;
    DROP TABLE IF EXISTS workflow_step;
    DROP TABLE IF EXISTS workflow_version;
    DROP TABLE IF EXISTS workflow_definition;
    DROP FUNCTION IF EXISTS workflow_step_immutable;
    DROP FUNCTION IF EXISTS workflow_version_immutable;
  `);
};
