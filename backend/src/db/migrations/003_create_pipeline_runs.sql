CREATE TABLE IF NOT EXISTS pipeline_runs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  external_id     TEXT NOT NULL,
  provider        TEXT NOT NULL,
  branch          TEXT NOT NULL DEFAULT 'unknown',
  commit_sha      TEXT,
  commit_message  TEXT,
  triggered_by    TEXT,
  status          TEXT NOT NULL CHECK (status IN ('queued','running','success','failed','cancelled','unknown')),
  started_at      TIMESTAMPTZ,
  finished_at     TIMESTAMPTZ,
  duration_secs   INT GENERATED ALWAYS AS (
    CASE WHEN started_at IS NOT NULL AND finished_at IS NOT NULL
    THEN EXTRACT(EPOCH FROM (finished_at - started_at))::INT
    ELSE NULL END
  ) STORED,
  raw_payload     JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, external_id)
);

CREATE INDEX IF NOT EXISTS idx_pipeline_runs_project_id  ON pipeline_runs(project_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_runs_status      ON pipeline_runs(status);
CREATE INDEX IF NOT EXISTS idx_pipeline_runs_started_at  ON pipeline_runs(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_pipeline_runs_branch      ON pipeline_runs(branch);
