const express = require('express');
const db      = require('../db/client');
const { authMiddleware } = require('../middleware/auth');
const { createError } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authMiddleware);

async function assertProjectOwner(projectId, userId) {
  const { rows } = await db.query(
    'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
    [projectId, userId]
  );
  if (!rows[0]) throw createError(404, 'NOT_FOUND', 'Project not found');
}

router.get('/:projectId/runs', async (req, res, next) => {
  try {
    const { projectId } = req.params;
    await assertProjectOwner(projectId, req.user.id);

    const page  = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const offset = (page - 1) * limit;
    const branch = req.query.branch;

    const params = [projectId];
    let branchFilter = '';
    if (branch) {
      params.push(branch);
      branchFilter = `AND branch = $${params.length}`;
    }

    const countResult = await db.query(
      `SELECT COUNT(*) FROM pipeline_runs WHERE project_id = $1 ${branchFilter}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    params.push(limit, offset);
    const { rows } = await db.query(
      `SELECT id, external_id, provider, branch, commit_sha, commit_message,
              triggered_by, status, started_at, finished_at, duration_secs, created_at
       FROM pipeline_runs
       WHERE project_id = $1 ${branchFilter}
       ORDER BY started_at DESC NULLS LAST
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      data: rows,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:projectId/runs/:runId', async (req, res, next) => {
  try {
    const { projectId, runId } = req.params;
    await assertProjectOwner(projectId, req.user.id);

    const { rows: runs } = await db.query(
      'SELECT * FROM pipeline_runs WHERE id = $1 AND project_id = $2',
      [runId, projectId]
    );
    if (!runs[0]) return next(createError(404, 'NOT_FOUND', 'Run not found'));

    const { rows: steps } = await db.query(
      'SELECT * FROM pipeline_steps WHERE run_id = $1 ORDER BY started_at',
      [runId]
    );

    const { rows: tests } = await db.query(
      'SELECT * FROM test_results WHERE run_id = $1 ORDER BY test_name LIMIT 500',
      [runId]
    );

    res.json({ data: { ...runs[0], steps, tests } });
  } catch (err) {
    next(err);
  }
});

router.get('/:projectId/alerts', async (req, res, next) => {
  try {
    const { projectId } = req.params;
    await assertProjectOwner(projectId, req.user.id);

    const resolved = req.query.resolved === 'true';
    const { rows } = await db.query(
      `SELECT * FROM alerts WHERE project_id = $1 AND resolved = $2
       ORDER BY created_at DESC LIMIT 50`,
      [projectId, resolved]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
