/**
 * D.9 hardening — restore append-only guarantees undermined by the broad
 * default table privileges introduced in 20261203000000.
 *
 * `ALTER DEFAULT PRIVILEGES ... GRANT SELECT, INSERT, UPDATE, DELETE` applied
 * UPDATE/DELETE to every later table, including evidence tables whose own
 * migrations granted only SELECT/INSERT. Existing grants are revoked here and
 * future tables must grant mutation explicitly.
 */

export const up = (pgm) => {
  pgm.sql(`
    REVOKE UPDATE, DELETE ON audit_event, wm_activity, wf_execution_transition,
      workflow_instance_event, ai_agent_trace FROM atlas_app;

    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE UPDATE, DELETE ON TABLES FROM atlas_app;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT UPDATE, DELETE ON TABLES TO atlas_app;
    GRANT UPDATE, DELETE ON audit_event, wm_activity, wf_execution_transition,
      workflow_instance_event, ai_agent_trace TO atlas_app;
  `);
};
