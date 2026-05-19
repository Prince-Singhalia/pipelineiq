CREATE TABLE IF NOT EXISTS pipeline_steps (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id          UUID NOT NULL REFERENCES pipeline_runs(id) ON DELETE CASCADE,
  project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('success','failed','skipped','cancelled','unknown')),
  started_at      TIMESTAMPTZ,
  finished_at     TIMESTAMPTZ,
  duration_secs   INT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_steps_run_id     ON pipeline_steps(run_id);
CREATE INDEX IF NOT EXISTS idx_steps_project_id ON pipeline_steps(project_id);
CREATE INDEX IF NOT EXISTS idx_steps_name       ON pipeline_steps(name);
