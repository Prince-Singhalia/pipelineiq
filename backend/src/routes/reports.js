const express = require('express');
const { customAlphabet } = require('nanoid');
const db = require('../db/client');
const config = require('../config');
const { authMiddleware } = require('../middleware/auth');
const { createError } = require('../middleware/errorHandler');
const { buildPublicReport } = require('../services/reportGenerator');

const nanoid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 12);

const router = express.Router();

async function assertProjectOwner(projectId, userId) {
  const { rows } = await db.query(
    'SELECT * FROM projects WHERE id = $1 AND user_id = $2',
    [projectId, userId]
  );
  if (!rows[0]) throw createError(404, 'NOT_FOUND', 'Project not found');
  return rows[0];
}

router.post('/:projectId/enable', authMiddleware, async (req, res, next) => {
  try {
    await assertProjectOwner(req.params.projectId, req.user.id);
    const slug = nanoid();

    const { rows } = await db.query(
      `UPDATE projects SET report_slug = $1, report_enabled = TRUE
       WHERE id = $2 RETURNING report_slug`,
      [slug, req.params.projectId]
    );

    const publicUrl = `${config.frontendUrl}/report/${rows[0].report_slug}`;
    res.json({ slug: rows[0].report_slug, url: publicUrl });
  } catch (err) {
    next(err);
  }
});

router.get('/:projectId/disable', authMiddleware, async (req, res, next) => {
  try {
    await assertProjectOwner(req.params.projectId, req.user.id);
    await db.query(
      'UPDATE projects SET report_enabled = FALSE WHERE id = $1',
      [req.params.projectId]
    );
    res.json({ disabled: true });
  } catch (err) {
    next(err);
  }
});

const publicRouter = express.Router();

publicRouter.get('/report/:slug', async (req, res, next) => {
  try {
    const report = await buildPublicReport(req.params.slug);
    if (!report) return next(createError(404, 'NOT_FOUND', 'Report not found or disabled'));
    res.json(report);
  } catch (err) {
    next(err);
  }
});

module.exports = { router, publicRouter };
