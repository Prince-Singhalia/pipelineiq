const express = require('express');
const db      = require('../db/client');
const { pipelineQueue } = require('../queue/client');
const { githubWebhookVerify, gitlabWebhookVerify } = require('../middleware/webhookVerify');
const { createError } = require('../middleware/errorHandler');

const router = express.Router();

async function loadProject(req, res, next) {
  try {
    const { rows } = await db.query(
      'SELECT * FROM projects WHERE webhook_token = $1',
      [req.params.token]
    );
    if (!rows[0]) return next(createError(404, 'NOT_FOUND', 'Invalid webhook token'));
    req.project = rows[0];
    req.rawBody = req.body;
    next();
  } catch (err) {
    next(err);
  }
}

function parseJsonBody(req, res, next) {
  try {
    req.parsedPayload = JSON.parse(req.body.toString('utf8'));
    next();
  } catch {
    next(createError(400, 'INVALID_JSON', 'Invalid JSON payload'));
  }
}

router.post(
  '/github/:token',
  express.raw({ type: 'application/json' }),
  loadProject,
  parseJsonBody,
  githubWebhookVerify,
  async (req, res, next) => {
    try {
      const event = req.headers['x-github-event'];
      await pipelineQueue.add({
        type: 'github',
        event,
        payload: req.parsedPayload,
        projectId: req.project.id,
      });
      res.status(200).json({ received: true });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/gitlab/:token',
  express.raw({ type: 'application/json' }),
  loadProject,
  parseJsonBody,
  gitlabWebhookVerify,
  async (req, res, next) => {
    try {
      const event = req.headers['x-gitlab-event'] || req.parsedPayload.object_kind;
      await pipelineQueue.add({
        type: 'gitlab',
        event,
        payload: req.parsedPayload,
        projectId: req.project.id,
      });
      res.status(200).json({ received: true });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/jenkins/:token',
  express.raw({ type: 'application/json' }),
  loadProject,
  parseJsonBody,
  async (req, res, next) => {
    try {
      await pipelineQueue.add({
        type: 'jenkins',
        event: 'build',
        payload: req.parsedPayload,
        projectId: req.project.id,
      });
      res.status(200).json({ received: true });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
