/**
 * D.7 correction — persist cumulative budget consumption on the agent run.
 *
 * `ai_agent_run.budget` keeps the configured limits from the pinned version.
 * `budget_consumed` holds counters that survive approval waits, resumes and
 * repeated tool proposals. Existing runs start at zero consumption.
 */

export const up = (pgm) => {
  pgm.sql(`
    ALTER TABLE ai_agent_run
      ADD COLUMN budget_consumed jsonb NOT NULL
        DEFAULT '{"steps":0,"toolCalls":0,"providerCalls":0}'::jsonb;

    COMMENT ON COLUMN ai_agent_run.budget IS 'Configured limits pinned from the agent version.';
    COMMENT ON COLUMN ai_agent_run.budget_consumed IS 'Cumulative consumption for the durable run.';
  `);
};

export const down = (pgm) => {
  pgm.sql(`ALTER TABLE ai_agent_run DROP COLUMN IF EXISTS budget_consumed;`);
};
