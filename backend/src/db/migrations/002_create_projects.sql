CREATE TABLE IF NOT EXISTS projects (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  provider        TEXT NOT NULL CHECK (provider IN ('github', 'gitlab', 'jenkins')),
  repo_url        TEXT,
  webhook_secret  TEXT NOT NULL,
  webhook_token   TEXT NOT NULL UNIQUE,
  hourly_rate     NUMERIC(10,2) NOT NULL DEFAULT 50.00,
  team_size       INT NOT NULL DEFAULT 5,
  report_slug     TEXT UNIQUE,
  report_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_webhook_token ON projects(webhook_token);
