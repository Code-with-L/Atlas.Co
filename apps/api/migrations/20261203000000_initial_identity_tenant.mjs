/**
 * D.2 — first application migration: identity, organisation, workspace,
 * membership, explicit-deny policy and append-only audit foundations.
 *
 * Tenant integrity rules:
 * - every tenant-owned table carries organization_id;
 * - workspace child rows use composite (organization_id, workspace_id) FKs;
 * - names are unique within an organisation;
 * - RLS is enabled with FORCE and is defence in depth only.
 *
 * Runtime role atlas_app is non-owner, non-superuser and never BYPASSRLS.
 */

export const up = (pgm) => {
  pgm.sql(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'atlas_app') THEN
        CREATE ROLE atlas_app LOGIN;
      END IF;
    END
    $$;
  `);

  pgm.sql(`
    CREATE TABLE atlas_user (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      issuer text NOT NULL,
      subject text NOT NULL,
      email text,
      display_name text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
      credential_version integer NOT NULL DEFAULT 1 CHECK (credential_version > 0),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (issuer, subject)
    );
  `);

  pgm.sql(`
    CREATE TABLE atlas_session (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
      credential_version integer NOT NULL,
      expires_at timestamptz NOT NULL,
      revoked_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX atlas_session_user_idx ON atlas_session (user_id);
  `);

  pgm.sql(`
    CREATE TABLE organization (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
      slug text NOT NULL CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (slug)
    );
  `);

  pgm.sql(`
    CREATE TABLE organization_membership (
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
      role text NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (organization_id, user_id)
    );
    CREATE INDEX organization_membership_user_idx
      ON organization_membership (user_id) WHERE status = 'active';
  `);

  pgm.sql(`
    CREATE TABLE workspace (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
      slug text NOT NULL CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (organization_id, slug),
      UNIQUE (organization_id, id)
    );
  `);

  pgm.sql(`
    CREATE TABLE workspace_membership (
      organization_id uuid NOT NULL,
      workspace_id uuid NOT NULL,
      user_id uuid NOT NULL REFERENCES atlas_user(id) ON DELETE CASCADE,
      role text NOT NULL CHECK (role IN ('admin', 'member')),
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (workspace_id, user_id),
      CONSTRAINT workspace_membership_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id) ON DELETE CASCADE
    );
    CREATE INDEX workspace_membership_user_idx
      ON workspace_membership (user_id) WHERE status = 'active';
  `);

  pgm.sql(`
    CREATE TABLE permission_deny (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
      workspace_id uuid,
      user_id uuid,
      action text NOT NULL CHECK (char_length(action) BETWEEN 1 AND 120),
      resource_scope text,
      reason_code text NOT NULL,
      created_by uuid NOT NULL REFERENCES atlas_user(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT permission_deny_workspace_tenant_fk
        FOREIGN KEY (organization_id, workspace_id)
        REFERENCES workspace (organization_id, id)
    );
    CREATE INDEX permission_deny_lookup_idx
      ON permission_deny (organization_id, workspace_id, user_id, action);
  `);

  pgm.sql(`
    CREATE TABLE audit_event (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid,
      workspace_id uuid,
      actor_user_id uuid,
      action text NOT NULL,
      resource_type text NOT NULL,
      resource_id text,
      correlation_id text,
      decision_reference text,
      detail jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX audit_event_org_idx ON audit_event (organization_id, created_at DESC);
    CREATE INDEX audit_event_actor_idx ON audit_event (actor_user_id, created_at DESC);
  `);

  // Row-level security: defense in depth, never the primary authorization control.
  pgm.sql(`
    ALTER TABLE organization_membership ENABLE ROW LEVEL SECURITY;
    ALTER TABLE organization_membership FORCE ROW LEVEL SECURITY;
    CREATE POLICY organization_membership_visibility ON organization_membership
      USING (
        user_id = nullif(current_setting('app.actor_id', true), '')::uuid
        OR organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid
      )
      WITH CHECK (
        user_id = nullif(current_setting('app.actor_id', true), '')::uuid
        OR organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid
      );

    ALTER TABLE workspace ENABLE ROW LEVEL SECURITY;
    ALTER TABLE workspace FORCE ROW LEVEL SECURITY;
    CREATE POLICY workspace_tenant_isolation ON workspace
      USING (organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
      WITH CHECK (organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

    ALTER TABLE workspace_membership ENABLE ROW LEVEL SECURITY;
    ALTER TABLE workspace_membership FORCE ROW LEVEL SECURITY;
    CREATE POLICY workspace_membership_visibility ON workspace_membership
      USING (
        user_id = nullif(current_setting('app.actor_id', true), '')::uuid
        OR organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid
      )
      WITH CHECK (
        user_id = nullif(current_setting('app.actor_id', true), '')::uuid
        OR organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid
      );

    ALTER TABLE permission_deny ENABLE ROW LEVEL SECURITY;
    ALTER TABLE permission_deny FORCE ROW LEVEL SECURITY;
    CREATE POLICY permission_deny_tenant_isolation ON permission_deny
      USING (organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
      WITH CHECK (organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

    ALTER TABLE audit_event ENABLE ROW LEVEL SECURITY;
    ALTER TABLE audit_event FORCE ROW LEVEL SECURITY;
    CREATE POLICY audit_event_visibility ON audit_event
      USING (
        organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid
        OR actor_user_id = nullif(current_setting('app.actor_id', true), '')::uuid
      )
      WITH CHECK (
        organization_id = nullif(current_setting('app.tenant_id', true), '')::uuid
        OR actor_user_id = nullif(current_setting('app.actor_id', true), '')::uuid
      );
  `);

  pgm.sql(`
    GRANT USAGE ON SCHEMA public TO atlas_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON
      atlas_user, atlas_session, organization, organization_membership,
      workspace, workspace_membership, permission_deny TO atlas_app;
    GRANT SELECT, INSERT ON audit_event TO atlas_app;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO atlas_app;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS audit_event;
    DROP TABLE IF EXISTS permission_deny;
    DROP TABLE IF EXISTS workspace_membership;
    DROP TABLE IF EXISTS workspace;
    DROP TABLE IF EXISTS organization_membership;
    DROP TABLE IF EXISTS organization;
    DROP TABLE IF EXISTS atlas_session;
    DROP TABLE IF EXISTS atlas_user;
  `);
};
