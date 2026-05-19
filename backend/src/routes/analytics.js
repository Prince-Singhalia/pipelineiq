const express = require('express');
const db      = require('../db/client');
const { authMiddleware } = require('../middleware/auth');
const { createError } = require('../middleware/errorHandler');
const { detectFlakyTests } = require('../services/flakyDetector');
const { calculateCost } = require('../services/costCalculator');
const { getSummary, getDurationTrend } = require('../services/reportGenerator');

const router = express.Router();
router.use(authMiddleware);

async function assertProjectOwner(projectId, userId) {
  const { rows } = await db.query(
    'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
    [projectId, userId]
  );
  if (!rows[0]) throw createError(404, 'NOT_FOUND', 'Project not found');
}

router.get('/:projectId/summary', async (req, res, next) => {
  try {
    const days = parseInt(req.query.days || '30', 10);
    await assertProjectOwner(req.params.projectId, req.user.id);
    const summary = await getSummary(req.params.projectId, days);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

router.get('/:projectId/flaky-tests', async (req, res, next) => {
  try {
    const days = parseInt(req.query.days || '30', 10);
    await assertProjectOwner(req.params.projectId, req.user.id);
    const tests = await detectFlakyTests(req.params.projectId, days);
    res.json({ data: tests });
  } catch (err) {
    next(err);
  }
});

router.get('/:projectId/cost', async (req, res, next) => {
  try {
    const days = parseInt(req.query.days || '30', 10);
    await assertProjectOwner(req.params.projectId, req.user.id);
    const cost = await calculateCost(req.params.projectId, days);
    res.json(cost);
  } catch (err) {
    next(err);
  }
});

router.get('/:projectId/duration-trend', async (req, res, next) => {
  try {
    const days = parseInt(req.query.days || '30', 10);
    const branch = req.query.branch || null;
    await assertProjectOwner(req.params.projectId, req.user.id);
    const trend = await getDurationTrend(req.params.projectId, days, branch);
    res.json({ data: trend });
  } catch (err) {
    next(err);
  }
});

router.get('/:projectId/step-breakdown', async (req, res, next) => {
  try {
    const days = parseInt(req.query.days || '7', 10);
    await assertProjectOwner(req.params.projectId, req.user.id);

    const { rows } = await db.query(
      `SELECT ps.name AS step_name,
              ROUND(AVG(ps.duration_secs)) AS avg_duration,
              ROUND(100.0 * SUM(CASE WHEN ps.status = 'failed' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 1) AS failure_rate,
              COUNT(*) AS run_count
       FROM pipeline_steps ps
       JOIN pipeline_runs pr ON pr.id = ps.run_id
       WHERE ps.project_id = $1
         AND pr.started_at > NOW() - ($2 || ' days')::INTERVAL
         AND ps.duration_secs IS NOT NULL
       GROUP BY ps.name
       ORDER BY avg_duration DESC`,
      [req.params.projectId, String(days)]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/:projectId/failure-analysis', async (req, res, next) => {
  try {
    const days = parseInt(req.query.days || '30', 10);
    await assertProjectOwner(req.params.projectId, req.user.id);
    const projectId = req.params.projectId;

    const { rows: byBranch } = await db.query(
      `SELECT branch,
              SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failures,
              COUNT(*) AS total,
              ROUND(100.0 * SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 1) AS rate
       FROM pipeline_runs
       WHERE project_id = $1 AND started_at > NOW() - ($2 || ' days')::INTERVAL
       GROUP BY branch ORDER BY rate DESC`,
      [projectId, String(days)]
    );

    const { rows: byStep } = await db.query(
      `SELECT ps.name AS step,
              SUM(CASE WHEN ps.status = 'failed' THEN 1 ELSE 0 END) AS failures,
              COUNT(*) AS total,
              ROUND(100.0 * SUM(CASE WHEN ps.status = 'failed' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 1) AS rate
       FROM pipeline_steps ps
       JOIN pipeline_runs pr ON pr.id = ps.run_id
       WHERE ps.project_id = $1 AND pr.started_at > NOW() - ($2 || ' days')::INTERVAL
       GROUP BY ps.name ORDER BY rate DESC`,
      [projectId, String(days)]
    );

    const { rows: byHour } = await db.query(
      `SELECT EXTRACT(HOUR FROM started_at)::INT AS hour_of_day,
              SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failures,
              COUNT(*) AS total,
              ROUND(100.0 * SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 1) AS rate
       FROM pipeline_runs
       WHERE project_id = $1 AND started_at > NOW() - ($2 || ' days')::INTERVAL
       GROUP BY EXTRACT(HOUR FROM started_at)
       ORDER BY hour_of_day`,
      [projectId, String(days)]
    );

    const { rows: recentFailures } = await db.query(
      `SELECT pr.id AS run_id, pr.branch, pr.commit_sha, pr.started_at,
              (SELECT ps.name FROM pipeline_steps ps
               WHERE ps.run_id = pr.id AND ps.status = 'failed' LIMIT 1) AS step_that_failed
       FROM pipeline_runs pr
       WHERE pr.project_id = $1 AND pr.status = 'failed'
         AND pr.started_at > NOW() - ($2 || ' days')::INTERVAL
       ORDER BY pr.started_at DESC LIMIT 20`,
      [projectId, String(days)]
    );

    res.json({
      by_branch: byBranch,
      by_step: byStep,
      by_hour: byHour,
      recent_failures: recentFailures,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/dashboard', async (req, res, next) => {
  try {
    const { rows: projects } = await db.query(
      'SELECT id FROM projects WHERE user_id = $1',
      [req.user.id]
    );

    if (!projects.length) {
      return res.json({
        total_runs: 0,
        success_rate: 0,
        total_cost_mtd: 0,
        flaky_test_count: 0,
        duration_trend: [],
        projects: [],
      });
    }

    const projectIds = projects.map((p) => p.id);
    const days = 30;

    const { rows: stats } = await db.query(
      `SELECT COUNT(*) AS total_runs,
              ROUND(100.0 * SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 1) AS success_rate
       FROM pipeline_runs
       WHERE project_id = ANY($1) AND started_at > NOW() - ($2 || ' days')::INTERVAL`,
      [projectIds, String(days)]
    );

    let totalCost = 0;
    let flakyCount = 0;
    for (const p of projects) {
      const cost = await calculateCost(p.id, days);
      totalCost += cost.total_cost_mtd;
      const flaky = await detectFlakyTests(p.id, days);
      flakyCount += flaky.length;
    }

    const { rows: trend } = await db.query(
      `SELECT DATE(started_at) AS date,
              ROUND(AVG(duration_secs)) AS avg_duration,
              PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY duration_secs) AS p50,
              PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY duration_secs) AS p95,
              COUNT(*) AS run_count
       FROM pipeline_runs
       WHERE project_id = ANY($1) AND duration_secs IS NOT NULL
         AND started_at > NOW() - ($2 || ' days')::INTERVAL
       GROUP BY DATE(started_at) ORDER BY date`,
      [projectIds, String(days)]
    );

    const { rows: projectSummaries } = await db.query(
      `SELECT p.id, p.name, p.provider,
        (SELECT status FROM pipeline_runs WHERE project_id = p.id ORDER BY started_at DESC NULLS LAST LIMIT 1) AS last_run_status,
        (SELECT ROUND(100.0 * SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 1)
         FROM pipeline_runs WHERE project_id = p.id AND started_at > NOW() - INTERVAL '30 days') AS success_rate
       FROM projects p WHERE p.user_id = $1`,
      [req.user.id]
    );

    res.json({
      total_runs: parseInt(stats[0]?.total_runs || 0, 10),
      success_rate: parseFloat(stats[0]?.success_rate || 0),
      total_cost_mtd: Math.round(totalCost * 100) / 100,
      flaky_test_count: flakyCount,
      duration_trend: trend.map((r) => ({
        date: r.date,
        avg_duration: parseInt(r.avg_duration, 10),
        p50: Math.round(parseFloat(r.p50)),
        p95: Math.round(parseFloat(r.p95)),
        run_count: parseInt(r.run_count, 10),
      })),
      projects: projectSummaries,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
