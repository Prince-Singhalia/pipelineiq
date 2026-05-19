const db = require('../db/client');
const { detectFlakyTests } = require('./flakyDetector');
const { calculateCost } = require('./costCalculator');

async function getSummary(projectId, days = 30) {
  const { rows } = await db.query(
    `SELECT
       COUNT(*) AS total_runs,
       ROUND(100.0 * SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 1) AS success_rate,
       ROUND(AVG(duration_secs)) AS avg_duration_secs,
       PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY duration_secs) AS p95_duration_secs,
       SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed_runs_count
     FROM pipeline_runs
     WHERE project_id = $1
       AND started_at > NOW() - ($2 || ' days')::INTERVAL`,
    [projectId, String(days)]
  );

  const flaky = await detectFlakyTests(projectId, days);
  const cost = await calculateCost(projectId, days);

  const { rows: trendRows } = await db.query(
    `SELECT DATE_TRUNC('day', started_at) AS day,
            AVG(duration_secs) AS avg_dur
     FROM pipeline_runs
     WHERE project_id = $1 AND duration_secs IS NOT NULL
       AND started_at > NOW() - ($2 || ' days')::INTERVAL
     GROUP BY DATE_TRUNC('day', started_at)
     ORDER BY day`,
    [projectId, String(days)]
  );

  let durationTrend = 'stable';
  if (trendRows.length >= 7) {
    const half = Math.floor(trendRows.length / 2);
    const firstHalf = trendRows.slice(0, half);
    const secondHalf = trendRows.slice(half);
    const avgFirst = firstHalf.reduce((s, r) => s + parseFloat(r.avg_dur), 0) / firstHalf.length;
    const avgSecond = secondHalf.reduce((s, r) => s + parseFloat(r.avg_dur), 0) / secondHalf.length;
    const change = (avgSecond - avgFirst) / avgFirst;
    if (change > 0.1) durationTrend = 'degrading';
    else if (change < -0.1) durationTrend = 'improving';
  }

  const stats = rows[0] || {};
  return {
    total_runs: parseInt(stats.total_runs || 0, 10),
    success_rate: parseFloat(stats.success_rate || 0),
    avg_duration_secs: parseInt(stats.avg_duration_secs || 0, 10),
    p95_duration_secs: Math.round(parseFloat(stats.p95_duration_secs || 0)),
    failed_runs_count: parseInt(stats.failed_runs_count || 0, 10),
    total_cost_mtd: cost.total_cost_mtd,
    flaky_test_count: flaky.length,
    duration_trend: durationTrend,
  };
}

async function getDurationTrend(projectId, days = 30, branch = null) {
  const params = [projectId, String(days)];
  let branchFilter = '';
  if (branch) {
    params.push(branch);
    branchFilter = `AND branch = $${params.length}`;
  }

  const { rows } = await db.query(
    `SELECT DATE(started_at) AS date,
            ROUND(AVG(duration_secs)) AS avg_duration,
            PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY duration_secs) AS p50,
            PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY duration_secs) AS p95,
            COUNT(*) AS run_count
     FROM pipeline_runs
     WHERE project_id = $1
       AND duration_secs IS NOT NULL
       AND started_at > NOW() - ($2 || ' days')::INTERVAL
       ${branchFilter}
     GROUP BY DATE(started_at)
     ORDER BY date`,
    params
  );

  return rows.map((r) => ({
    date: r.date,
    avg_duration: parseInt(r.avg_duration, 10),
    p50: Math.round(parseFloat(r.p50)),
    p95: Math.round(parseFloat(r.p95)),
    run_count: parseInt(r.run_count, 10),
  }));
}

async function buildPublicReport(slug) {
  const { rows: projects } = await db.query(
    `SELECT id, name, provider, report_enabled FROM projects
     WHERE report_slug = $1 AND report_enabled = TRUE`,
    [slug]
  );
  if (!projects[0]) return null;

  const project = projects[0];
  const summary = await getSummary(project.id, 30);
  const flakyTests = (await detectFlakyTests(project.id, 30)).slice(0, 5);
  const cost = await calculateCost(project.id, 30);
  const durationTrend = await getDurationTrend(project.id, 30);

  return {
    project: { name: project.name, provider: project.provider },
    summary,
    flaky_tests: flakyTests,
    cost: {
      total_cost_mtd: cost.total_cost_mtd,
      projected_annual: cost.projected_annual,
      baseline_duration: cost.baseline_duration,
    },
    duration_trend: durationTrend,
  };
}

module.exports = { getSummary, getDurationTrend, buildPublicReport };
