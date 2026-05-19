const express = require('express');
const crypto  = require('crypto');
const { nanoid } = require('nanoid');
const { z }   = require('zod');
const db      = require('../db/client');
const { authMiddleware } = require('../middleware/auth');
const { createError } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authMiddleware);

const createSchema = z.object({
  name:     z.string().min(1),
  provider: z.enum(['github', 'gitlab', 'jenkins']),
  repo_url: z.string().url().optional().nullable(),
  hourly_rate: z.number().positive().optional(),
  team_size:   z.number().int().positive().optional(),
});

const updateSchema = z.object({
  name:        z.string().min(1).optional(),
  repo_url:    z.string().url().optional().nullable(),
  hourly_rate: z.number().positive().optional(),
  team_size:   z.number().int().positive().optional(),
});

async function assertProjectOwner(projectId, userId) {
  const { rows } = await db.query(
    'SELECT * FROM projects WHERE id = $1 AND user_id = $2',
    [projectId, userId]
  );
  if (!rows[0]) throw createError(404, 'NOT_FOUND', 'Project not found');
  return rows[0];
}

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT p.*,
        (SELECT status FROM pipeline_runs WHERE project_id = p.id ORDER BY started_at DESC NULLS LAST LIMIT 1) AS last_run_status,
        (SELECT COUNT(*) FROM pipeline_runs WHERE project_id = p.id AND started_at > NOW() - INTERVAL '30 days') AS runs_30d
       FROM projects p WHERE p.user_id = $1 ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const webhookSecret = crypto.randomBytes(32).toString('hex');
    const webhookToken  = nanoid(24);

    const { rows } = await db.query(
      `INSERT INTO projects (user_id, name, provider, repo_url, webhook_secret, webhook_token, hourly_rate, team_size)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [
        req.user.id,
        data.name,
        data.provider,
        data.repo_url || null,
        webhookSecret,
        webhookToken,
        data.hourly_rate ?? 50,
        data.team_size ?? 5,
      ]
    );
    res.status(201).json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const project = await assertProjectOwner(req.params.id, req.user.id);
    res.json({ data: project });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    await assertProjectOwner(req.params.id, req.user.id);
    const data = updateSchema.parse(req.body);

    const fields = [];
    const values = [];
    let i = 1;

    for (const [key, val] of Object.entries(data)) {
      if (val !== undefined) {
        fields.push(`${key} = $${i++}`);
        values.push(val);
      }
    }
    if (!fields.length) return res.json({ data: await assertProjectOwner(req.params.id, req.user.id) });

    values.push(req.params.id);
    const { rows } = await db.query(
      `UPDATE projects SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      values
    );
    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await assertProjectOwner(req.params.id, req.user.id);
    await db.query('DELETE FROM projects WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.post('/:id/regenerate-secret', async (req, res, next) => {
  try {
    await assertProjectOwner(req.params.id, req.user.id);
    const webhookSecret = crypto.randomBytes(32).toString('hex');
    const { rows } = await db.query(
      'UPDATE projects SET webhook_secret = $1 WHERE id = $2 RETURNING webhook_secret, webhook_token, provider',
      [webhookSecret, req.params.id]
    );
    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
