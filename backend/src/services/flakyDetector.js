const db = require('../db/client');

const FLAKY_DETECTION_SQL = `
  WITH test_stats AS (
    SELECT
      tr.test_name,
      tr.suite,
      COUNT(*)                                                           AS total_runs,
      SUM(CASE WHEN tr.status = 'failed' THEN 1 ELSE 0 END)            AS failures,
      SUM(CASE WHEN tr.status = 'passed' THEN 1 ELSE 0 END)            AS passes,
      MIN(tr.created_at)                                                 AS first_seen,
      MAX(tr.created_at)                                                 AS last_seen,
      AVG(tr.duration_ms)                                                AS avg_duration_ms
    FROM test_results tr
    WHERE tr.project_id = $1
      AND tr.created_at  > NOW() - ($2 || ' days')::INTERVAL
      AND tr.status IN ('passed','failed')
    GROUP BY tr.test_name, tr.suite
    HAVING
      SUM(CASE WHEN tr.status = 'failed' THEN 1 ELSE 0 END) > 0
      AND SUM(CASE WHEN tr.status = 'passed' THEN 1 ELSE 0 END) > 0
  )
  SELECT
    test_name,
    suite,
    total_runs,
    failures,
    passes,
    ROUND(failures * 100.0 / total_runs, 1)           AS flake_rate,
    LEAST(100, total_runs * 5)                         AS confidence,
    first_seen,
    last_seen,
    ROUND(avg_duration_ms)                             AS avg_duration_ms,
    CASE
      WHEN failures * 100.0 / total_runs >= 50 THEN 'critical'
      WHEN failures * 100.0 / total_runs >= 25 THEN 'high'
      WHEN failures * 100.0 / total_runs >= 10 THEN 'medium'
      ELSE 'low'
    END AS severity
  FROM test_stats
  ORDER BY flake_rate DESC, total_runs DESC;
`;

async function detectFlakyTests(projectId, days = 30) {
  const { rows } = await db.query(FLAKY_DETECTION_SQL, [projectId, String(days)]);
  return rows;
}

async function detectAndSaveAlerts(projectId, days = 30) {
  const flaky = await detectFlakyTests(projectId, days);

  for (const test of flaky) {
    const title = `Flaky test: ${test.test_name}`;
    const { rows: existing } = await db.query(
      `SELECT id FROM alerts
       WHERE project_id = $1 AND type = 'flaky_test' AND title = $2 AND resolved = FALSE`,
      [projectId, title]
    );
    if (existing.length > 0) continue;

    await db.query(
      `INSERT INTO alerts (project_id, type, severity, title, description, metadata)
       VALUES ($1, 'flaky_test', $2, $3, $4, $5)`,
      [
        projectId,
        test.severity,
        title,
        `Test flakes ${test.flake_rate}% of the time across ${test.total_runs} runs`,
        JSON.stringify({
          test_name: test.test_name,
          suite: test.suite,
          flake_rate: test.flake_rate,
          confidence: test.confidence,
        }),
      ]
    );
  }

  return flaky;
}

module.exports = { detectFlakyTests, detectAndSaveAlerts, FLAKY_DETECTION_SQL };
