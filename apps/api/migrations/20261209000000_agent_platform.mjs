/**
 * D.7 — Agent platform.
 *
 * Intelligence owns these records. D.6 remains the sole owner of durable
 * approvals, execution state and idempotency; agent runs link to D.6 rows.
 * Agent principals are atlas_user rows with issuer 'atlas-agent' and no
 * session, created through the existing identity boundary.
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
    CREATE TABLE ai_agent (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
      description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
      status text NOT NULL DEFAULT 'enabled' CHECK (status IN ('enabled','disabled')),
      agent_principal_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT ai_agent_tenant_fk
        FOREIGN KEY (organization_id, workspace_id) REFERENCES workspace (organization_id, id),
      UNIQUE (organization_id, workspace_id, name),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX ai_agent_status_idx ON ai_agent (organization_id, workspace_id, status);
  `);

  pgm.sql(`
    CREATE TABLE ai_agent_version (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      agent_id uuid NOT NULL,
      version integer NOT NULL CHECK (version > 0),
      instructions text NOT NULL CHECK (char_length(instructions) BETWEEN 1 AND 4000),
      configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
      tool_keys text[] NOT NULL DEFAULT '{}',
      budget jsonb NOT NULL DEFAULT '{"maxSteps":6,"maxToolCalls":6,"maxProviderCalls":2}'::jsonb,
      provider_adapter text NOT NULL DEFAULT 'mock-deterministic',
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT ai_agent_version_tenant_fk
        FOREIGN KEY (organization_id, workspace_id) REFERENCES workspace (organization_id, id),
      CONSTRAINT ai_agent_version_agent_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, agent_id)
        REFERENCES ai_agent (organization_id, workspace_id, id) ON DELETE CASCADE,
      UNIQUE (agent_id, version),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX ai_agent_version_agent_idx ON ai_agent_version (agent_id, version DESC);
  `);

  pgm.sql(`
    CREATE TABLE ai_agent_run (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      agent_id uuid NOT NULL,
      agent_version_id uuid NOT NULL,
      agent_principal_id uuid NOT NULL,
      requested_by uuid NOT NULL REFERENCES atlas_user(id),
      d6_execution_id uuid,
      status text NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued','running','awaiting_approval','completed','failed','halted','unresolved')),
      outcome jsonb,
      halt_reason text,
      budget jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      completed_at timestamptz,
      CONSTRAINT ai_agent_run_tenant_fk
        FOREIGN KEY (organization_id, workspace_id) REFERENCES workspace (organization_id, id),
      CONSTRAINT ai_agent_run_agent_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, agent_id)
        REFERENCES ai_agent (organization_id, workspace_id, id),
      CONSTRAINT ai_agent_run_version_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, agent_version_id)
        REFERENCES ai_agent_version (organization_id, workspace_id, id),
      CONSTRAINT ai_agent_run_execution_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, d6_execution_id)
        REFERENCES wf_execution (organization_id, workspace_id, id),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX ai_agent_run_agent_idx ON ai_agent_run (organization_id, workspace_id, agent_id, created_at DESC);
    CREATE INDEX ai_agent_run_status_idx ON ai_agent_run (organization_id, workspace_id, status);
  `);

  pgm.sql(`
    CREATE TABLE ai_agent_trace (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      run_id uuid NOT NULL,
      sequence integer NOT NULL CHECK (sequence > 0),
      event_type text NOT NULL CHECK (char_length(event_type) BETWEEN 1 AND 80),
      actor_id uuid NOT NULL,
      principal_id uuid,
      detail jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT ai_agent_trace_tenant_fk
        FOREIGN KEY (organization_id, workspace_id) REFERENCES workspace (organization_id, id),
      CONSTRAINT ai_agent_trace_run_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, run_id)
        REFERENCES ai_agent_run (organization_id, workspace_id, id) ON DELETE CASCADE,
      UNIQUE (run_id, sequence)
    );
    CREATE INDEX ai_agent_trace_run_idx ON ai_agent_trace (run_id, sequence);
  `);

  pgm.sql(`
    ${['ai_agent', 'ai_agent_version', 'ai_agent_run', 'ai_agent_trace']
      .map(
        (table) => `
          ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;
          ALTER TABLE ${table} FORCE ROW LEVEL SECURITY;
          CREATE POLICY ${table}_tenant_isolation ON ${table} ${TENANT_POLICY};`,
      )
      .join('\n')}
  `);

  pgm.sql(`
    GRANT SELECT, INSERT, UPDATE, DELETE ON ai_agent, ai_agent_version, ai_agent_run TO atlas_app;
    -- Trace is append-only evidence, separate from the immutable audit trail.
    GRANT SELECT, INSERT ON ai_agent_trace TO atlas_app;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS ai_agent_trace;
    DROP TABLE IF EXISTS ai_agent_run;
    DROP TABLE IF EXISTS ai_agent_version;
    DROP TABLE IF EXISTS ai_agent;
  `);
};
