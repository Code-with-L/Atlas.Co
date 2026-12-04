/**
 * D.4 — Core CRM foundation.
 *
 * Data Foundation provides tenant-safe mechanisms: strongly typed master rows,
 * labelled many-to-many associations, list/entry substrate and shared record
 * identity. CRM & Sales owns the business meaning (customer/company, lead,
 * opportunity, pipeline stages). No universal EAV store and no Deal entity.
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
    CREATE TABLE crm_record (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      record_type text NOT NULL CHECK (record_type IN ('customer','company','lead','opportunity')),
      name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
      email text CHECK (email IS NULL OR email ~ '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$'),
      phone text CHECK (phone IS NULL OR char_length(phone) <= 50),
      company text CHECK (company IS NULL OR char_length(company) <= 200),
      amount numeric(14,2) CHECK (amount IS NULL OR amount >= 0),
      stage text CHECK (stage IS NULL OR char_length(stage) BETWEEN 1 AND 80),
      close_date date,
      lead_status text CHECK (lead_status IS NULL OR lead_status IN ('open','converted')),
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT crm_record_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id),
      UNIQUE (organization_id, workspace_id, id)
    );
    CREATE INDEX crm_record_lookup_idx ON crm_record (organization_id, workspace_id, record_type, name);
    CREATE INDEX crm_record_stage_idx ON crm_record (organization_id, workspace_id, stage);
    CREATE INDEX crm_record_close_date_idx ON crm_record (organization_id, workspace_id, close_date);
  `);

  pgm.sql(`
    CREATE TABLE crm_association (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL,
      workspace_id uuid NOT NULL,
      from_record_id uuid NOT NULL,
      to_record_id uuid NOT NULL,
      relationship_type text NOT NULL CHECK (relationship_type IN (
        'associated_with','customer_to_opportunity','lead_to_opportunity','contact_for','related_to'
      )),
      label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 80),
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      CHECK (from_record_id <> to_record_id),
      CONSTRAINT crm_association_from_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, from_record_id)
        REFERENCES crm_record (organization_id, workspace_id, id) ON DELETE CASCADE,
      CONSTRAINT crm_association_to_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, to_record_id)
        REFERENCES crm_record (organization_id, workspace_id, id) ON DELETE CASCADE,
      UNIQUE (organization_id, workspace_id, from_record_id, to_record_id, relationship_type, label)
    );
    CREATE INDEX crm_association_from_idx ON crm_association (organization_id, workspace_id, from_record_id);
    CREATE INDEX crm_association_to_idx ON crm_association (organization_id, workspace_id, to_record_id);
  `);

  pgm.sql(`
    CREATE TABLE pipeline_stage (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
      position integer NOT NULL CHECK (position >= 0),
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT pipeline_stage_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id),
      UNIQUE (organization_id, workspace_id, name),
      UNIQUE (organization_id, workspace_id, position)
    );
  `);

  pgm.sql(`
    CREATE TABLE crm_list (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid NOT NULL,
      name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
      kind text NOT NULL CHECK (kind IN ('managed','filtered')),
      filter_definition jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT crm_list_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id),
      UNIQUE (organization_id, workspace_id, name),
      UNIQUE (organization_id, workspace_id, id)
    );
  `);

  pgm.sql(`
    CREATE TABLE crm_list_entry (
      organization_id uuid NOT NULL,
      workspace_id uuid NOT NULL,
      list_id uuid NOT NULL,
      record_id uuid NOT NULL,
      list_only_attributes jsonb NOT NULL DEFAULT '{}'::jsonb,
      added_by uuid NOT NULL REFERENCES atlas_user(id),
      added_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (list_id, record_id),
      CONSTRAINT crm_list_entry_list_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, list_id)
        REFERENCES crm_list (organization_id, workspace_id, id) ON DELETE CASCADE,
      CONSTRAINT crm_list_entry_record_tenant_fk
        FOREIGN KEY (organization_id, workspace_id, record_id)
        REFERENCES crm_record (organization_id, workspace_id, id) ON DELETE CASCADE
    );
    CREATE INDEX crm_list_entry_tenant_idx ON crm_list_entry (organization_id, workspace_id, list_id);
  `);

  pgm.sql(`
    ALTER TABLE crm_record ENABLE ROW LEVEL SECURITY;
    ALTER TABLE crm_record FORCE ROW LEVEL SECURITY;
    CREATE POLICY crm_record_tenant_isolation ON crm_record ${TENANT_POLICY};

    ALTER TABLE crm_association ENABLE ROW LEVEL SECURITY;
    ALTER TABLE crm_association FORCE ROW LEVEL SECURITY;
    CREATE POLICY crm_association_tenant_isolation ON crm_association ${TENANT_POLICY};

    ALTER TABLE pipeline_stage ENABLE ROW LEVEL SECURITY;
    ALTER TABLE pipeline_stage FORCE ROW LEVEL SECURITY;
    CREATE POLICY pipeline_stage_tenant_isolation ON pipeline_stage ${TENANT_POLICY};

    ALTER TABLE crm_list ENABLE ROW LEVEL SECURITY;
    ALTER TABLE crm_list FORCE ROW LEVEL SECURITY;
    CREATE POLICY crm_list_tenant_isolation ON crm_list ${TENANT_POLICY};

    ALTER TABLE crm_list_entry ENABLE ROW LEVEL SECURITY;
    ALTER TABLE crm_list_entry FORCE ROW LEVEL SECURITY;
    CREATE POLICY crm_list_entry_tenant_isolation ON crm_list_entry ${TENANT_POLICY};
  `);

  pgm.sql(`
    GRANT SELECT, INSERT, UPDATE, DELETE ON
      crm_record, crm_association, pipeline_stage, crm_list, crm_list_entry TO atlas_app;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS crm_list_entry;
    DROP TABLE IF EXISTS crm_list;
    DROP TABLE IF EXISTS pipeline_stage;
    DROP TABLE IF EXISTS crm_association;
    DROP TABLE IF EXISTS crm_record;
  `);
};
