CREATE TABLE IF NOT EXISTS test_results (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id          UUID NOT NULL REFERENCES pipeline_runs(id) ON DELETE CASCADE,
  project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  suite           TEXT NOT NULL DEFAULT 'default',
  test_name       TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('passed','failed','skipped','error')),
  duration_ms     INT,
  error_message   TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_results_run_id      ON test_results(run_id);
CREATE INDEX IF NOT EXISTS idx_test_results_project_id  ON test_results(project_id);
CREATE INDEX IF NOT EXISTS idx_test_results_test_name   ON test_results(test_name);
CREATE INDEX IF NOT EXISTS idx_test_results_status      ON test_results(status);
