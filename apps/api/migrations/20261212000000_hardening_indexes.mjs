/**
 * D.9 hardening — indexes for measured access patterns introduced by D.6–D.8.
 * Additive only; no table or data changes.
 */

export const up = (pgm) => {
  pgm.sql(`
    -- Trigger relay filters the shared outbox by event type.
    CREATE INDEX wf_outbox_event_claim_idx
      ON wf_outbox (event_type, status, available_at);

    -- Worker dispatch selects due instances per tenant.
    CREATE INDEX workflow_instance_due_idx
      ON workflow_instance (organization_id, workspace_id, available_at)
      WHERE status IN ('created', 'retrying');

    -- Approval review lists pending requests by tenant and status.
    CREATE INDEX wf_approval_tenant_status_idx
      ON wf_approval (organization_id, workspace_id, status, created_at DESC);

    -- Execution history and dashboard read the newest runs first.
    CREATE INDEX ai_agent_run_recent_idx
      ON ai_agent_run (organization_id, workspace_id, created_at DESC);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP INDEX IF EXISTS ai_agent_run_recent_idx;
    DROP INDEX IF EXISTS wf_approval_tenant_status_idx;
    DROP INDEX IF EXISTS workflow_instance_due_idx;
    DROP INDEX IF EXISTS wf_outbox_event_claim_idx;
  `);
};
