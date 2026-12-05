/**
 * D.6 corrections — forward-only follow-up to 20261207000000.
 *
 * Adds server-owned requester/executor identity, unique lease tokens for
 * fencing, and the index used by expired-running recovery. Existing rows are
 * backfilled; previously applied migrations are never modified.
 */

export const up = (pgm) => {
  pgm.sql(`
    ALTER TABLE wf_execution
      ADD COLUMN requested_by uuid,
      ADD COLUMN executor_id uuid,
      ADD COLUMN lease_token uuid;

    -- Historical executions predate the explicit requester column; the original
    -- principal_id is the only authoritative identity available for backfill.
    UPDATE wf_execution SET requested_by = principal_id WHERE requested_by IS NULL;
    ALTER TABLE wf_execution ALTER COLUMN requested_by SET NOT NULL;

    ALTER TABLE wf_outbox ADD COLUMN lease_token uuid;
    ALTER TABLE wf_inbox ADD COLUMN lease_token uuid;

    CREATE INDEX wf_execution_recovery_idx
      ON wf_execution (organization_id, workspace_id, status, lease_expires_at);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP INDEX IF EXISTS wf_execution_recovery_idx;
    ALTER TABLE wf_execution DROP COLUMN IF EXISTS lease_token;
    ALTER TABLE wf_execution DROP COLUMN IF EXISTS executor_id;
    ALTER TABLE wf_execution DROP COLUMN IF EXISTS requested_by;
    ALTER TABLE wf_outbox DROP COLUMN IF EXISTS lease_token;
    ALTER TABLE wf_inbox DROP COLUMN IF EXISTS lease_token;
  `);
};
