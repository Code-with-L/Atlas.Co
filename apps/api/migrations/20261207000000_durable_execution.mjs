/**
 * D.6 — Durable approval, execution, outbox and inbox primitives.
 *
 * ATLAS owns all semantics. pg-boss is only a transport for handoff; these
 * tables are the durable source of truth. No agent or workflow feature tables.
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
    CREATE TABLE wf_approval (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      requested_by uuid NOT NULL REFERENCES atlas_user(id),
      delegation jsonb NOT NULL DEFAULT '{}'::jsonb,
      operation_type text NOT NULL CHECK (char_length(operation_type) BETWEEN 1 AND 120),
      operation_fingerprint text NOT NULL CHECK (char_length(operation_fingerprint) = 64),
      fingerprint_input jsonb NOT NULL,
      resource_type text NOT NULL,
      resource_id uuid NOT NULL,
      resource_version text NOT NULL,
      auth_decision_reference text,
      expires_at timestamptz NOT NULL,
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','approved','rejected','expired','consumed','cancelled')),
      decision_by uuid REFERENCES atlas_user(id),
      decision_reason text,
      decided_at timestamptz,
      execution_token uuid UNIQUE,
      consumed_at timestamptz,
      idempotency_key text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT wf_approval_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id),
      UNIQUE (organization_id, workspace_id, idempotency_key),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX wf_approval_pending_idx ON wf_approval (organization_id, workspace_id, status, expires_at);
  `);

  pgm.sql(`
    CREATE TABLE wf_execution (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      principal_id uuid NOT NULL,
      operation_type text NOT NULL CHECK (char_length(operation_type) BETWEEN 1 AND 120),
      operation_fingerprint text NOT NULL CHECK (char_length(operation_fingerprint) = 64),
      fingerprint_input jsonb NOT NULL,
      idempotency_key text NOT NULL,
      approval_id uuid,
      status text NOT NULL DEFAULT 'created'
        CHECK (status IN (
          'created','awaiting_approval','approved','queued','running',
          'completed','failed','cancelled','cancel_requested','unknown','dead_letter'
        )),
      failure_class text CHECK (failure_class IN ('transient','permanent')),
      attempt integer NOT NULL DEFAULT 0,
      lease_owner text,
      lease_expires_at timestamptz,
      last_error text,
      outcome jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      started_at timestamptz,
      completed_at timestamptz,
      CONSTRAINT wf_execution_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id),
      CONSTRAINT wf_execution_approval_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, approval_id)
        REFERENCES wf_approval (organization_id, workspace_id, id),
      UNIQUE (organization_id, workspace_id, idempotency_key),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX wf_execution_status_idx ON wf_execution (organization_id, workspace_id, status);
    CREATE INDEX wf_execution_lease_idx ON wf_execution (status, lease_expires_at);
  `);

  pgm.sql(`
    CREATE TABLE wf_execution_transition (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL,
      workspace_id uuid NOT NULL,
      execution_id uuid NOT NULL,
      from_status text NOT NULL,
      to_status text NOT NULL,
      actor_id uuid NOT NULL,
      reason text,
      detail jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT wf_transition_execution_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, execution_id)
        REFERENCES wf_execution (organization_id, workspace_id, id) ON DELETE CASCADE
    );
    CREATE INDEX wf_transition_execution_idx
      ON wf_execution_transition (organization_id, workspace_id, execution_id, created_at);
  `);

  pgm.sql(`
    CREATE TABLE wf_outbox (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      aggregate_type text NOT NULL,
      aggregate_id uuid NOT NULL,
      event_type text NOT NULL,
      event_id text NOT NULL,
      payload jsonb NOT NULL,
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','claimed','published','dead_letter')),
      attempts integer NOT NULL DEFAULT 0,
      available_at timestamptz NOT NULL DEFAULT now(),
      lease_owner text,
      lease_expires_at timestamptz,
      last_error text,
      published_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT wf_outbox_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id),
      UNIQUE (organization_id, workspace_id, event_id)
    );
    CREATE INDEX wf_outbox_claim_idx ON wf_outbox (status, available_at, lease_expires_at);
  `);

  pgm.sql(`
    CREATE TABLE wf_inbox (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      event_id text NOT NULL,
      consumer text NOT NULL,
      execution_id uuid,
      payload jsonb NOT NULL,
      status text NOT NULL DEFAULT 'received'
        CHECK (status IN ('received','processing','completed','failed','dead_letter')),
      attempts integer NOT NULL DEFAULT 0,
      lease_owner text,
      lease_expires_at timestamptz,
      last_error text,
      completed_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT wf_inbox_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id),
      CONSTRAINT wf_inbox_execution_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, execution_id)
        REFERENCES wf_execution (organization_id, workspace_id, id),
      UNIQUE (organization_id, workspace_id, consumer, event_id)
    );
    CREATE INDEX wf_inbox_claim_idx ON wf_inbox (consumer, status, lease_expires_at);
  `);

  pgm.sql(`
    CREATE TABLE wf_reconciliation (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      execution_id uuid NOT NULL,
      reason text NOT NULL,
      status text NOT NULL DEFAULT 'unknown' CHECK (status IN ('unknown','reconciled','needs_review')),
      external_key text,
      detail jsonb NOT NULL DEFAULT '{}'::jsonb,
      resolved_by uuid,
      resolved_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT wf_reconciliation_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id),
      CONSTRAINT wf_reconciliation_execution_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, execution_id)
        REFERENCES wf_execution (organization_id, workspace_id, id) ON DELETE CASCADE,
      UNIQUE (organization_id, workspace_id, execution_id, reason)
    );
  `);

  pgm.sql(`
    ${[
      'wf_approval',
      'wf_execution',
      'wf_execution_transition',
      'wf_outbox',
      'wf_inbox',
      'wf_reconciliation',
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
      wf_approval, wf_execution, wf_outbox, wf_inbox, wf_reconciliation TO atlas_app;
    -- Transition history is append-only evidence, not mutable execution state.
    GRANT SELECT, INSERT ON wf_execution_transition TO atlas_app;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS wf_reconciliation;
    DROP TABLE IF EXISTS wf_inbox;
    DROP TABLE IF EXISTS wf_outbox;
    DROP TABLE IF EXISTS wf_execution_transition;
    DROP TABLE IF EXISTS wf_execution;
    DROP TABLE IF EXISTS wf_approval;
  `);
};
