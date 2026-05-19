const db = require('../db/client');

async function getProjectRates(projectId) {
  const { rows } = await db.query(
    'SELECT hourly_rate, team_size FROM projects WHERE id = $1',
    [projectId]
  );
  if (!rows[0]) return { hourlyRate: 50, teamSize: 5 };
  return {
    hourlyRate: parseFloat(rows[0].hourly_rate),
    teamSize: parseInt(rows[0].team_size, 10),
  };
}

async function getBaselineDuration(projectId, days = 30) {
  const { rows } = await db.query(
    `SELECT PERCENTILE_CONT(0.10) WITHIN GROUP (ORDER BY duration_secs) AS p10
     FROM pipeline_runs
     WHERE project_id = $1 AND status = 'success'
       AND duration_secs IS NOT NULL
       AND started_at > NOW() - ($2 || ' days')::INTERVAL`,
    [projectId, String(days)]
  );
  return rows[0]?.p10 ? Math.round(parseFloat(rows[0].p10)) : 300;
}

function calcRunCost(wastedSecs, hourlyRate, teamSize) {
  return (wastedSecs / 3600) * hourlyRate * teamSize;
}

async function calculateCost(projectId, days = 30) {
  const { hourlyRate, teamSize } = await getProjectRates(projectId);
  const baseline = await getBaselineDuration(projectId, days);

  const { rows: runs } = await db.query(
    `SELECT id, duration_secs, started_at
     FROM pipeline_runs
     WHERE project_id = $1
       AND duration_secs IS NOT NULL
       AND started_at > NOW() - ($2 || ' days')::INTERVAL`,
    [projectId, String(days)]
  );

  let totalCostMtd = 0;
  let wastedHoursMtd = 0;
  const runCosts = [];

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  for (const run of runs) {
    const wasted = Math.max(0, run.duration_secs - baseline);
    const cost = calcRunCost(wasted, hourlyRate, teamSize);
    runCosts.push(cost);

    if (new Date(run.started_at) >= monthStart) {
      totalCostMtd += cost;
      wastedHoursMtd += wasted / 3600;
    }
  }

  const costPerRunAvg = runCosts.length
    ? runCosts.reduce((a, b) => a + b, 0) / runCosts.length
    : 0;

  const { rows: stepRows } = await db.query(
    `SELECT ps.name AS step_name,
            AVG(ps.duration_secs) AS avg_duration,
            SUM(GREATEST(0, ps.duration_secs - $3)) AS wasted_secs
     FROM pipeline_steps ps
     JOIN pipeline_runs pr ON pr.id = ps.run_id
     WHERE ps.project_id = $1
       AND pr.started_at > NOW() - ($2 || ' days')::INTERVAL
       AND ps.duration_secs IS NOT NULL
     GROUP BY ps.name
     ORDER BY wasted_secs DESC`,
    [projectId, String(days), baseline]
  );

  const costByStep = stepRows.map((s) => ({
    step_name: s.step_name,
    wasted_secs: Math.round(parseFloat(s.wasted_secs) || 0),
    cost: calcRunCost(parseFloat(s.wasted_secs) || 0, hourlyRate, teamSize),
  }));

  const { rows: weeklyRows } = await db.query(
    `SELECT DATE_TRUNC('week', pr.started_at) AS week,
            COUNT(*) AS runs,
            SUM(GREATEST(0, pr.duration_secs - $2)) AS wasted_secs
     FROM pipeline_runs pr
     WHERE pr.project_id = $1
       AND pr.duration_secs IS NOT NULL
       AND pr.started_at > NOW() - INTERVAL '84 days'
     GROUP BY DATE_TRUNC('week', pr.started_at)
     ORDER BY week ASC`,
    [projectId, baseline]
  );

  const weeklyTrend = weeklyRows.map((w) => ({
    week: w.week,
    runs: parseInt(w.runs, 10),
    cost: calcRunCost(parseFloat(w.wasted_secs) || 0, hourlyRate, teamSize),
  }));

  const avgDuration = runs.length
    ? Math.round(runs.reduce((s, r) => s + r.duration_secs, 0) / runs.length)
    : 0;

  const monthlyEstimate = totalCostMtd || (costPerRunAvg * runs.length);
  const projectedAnnual = monthlyEstimate * 12;

  return {
    total_cost_mtd: Math.round(totalCostMtd * 100) / 100,
    cost_per_run_avg: Math.round(costPerRunAvg * 100) / 100,
    wasted_hours_mtd: Math.round(wastedHoursMtd * 10) / 10,
    projected_annual: Math.round(projectedAnnual * 100) / 100,
    cost_by_step: costByStep,
    weekly_trend: weeklyTrend,
    baseline_duration: baseline,
    avg_duration: avgDuration,
    hourly_rate: hourlyRate,
    team_size: teamSize,
  };
}

module.exports = { calculateCost, getBaselineDuration };
