const crypto = require('crypto');
const { createError } = require('./errorHandler');

function verifyGitHubSignature(secret, rawBody, signatureHeader) {
  if (!signatureHeader) return false;
  const sig = Buffer.from(signatureHeader.replace('sha256=', ''), 'hex');
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest();
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(sig, expected);
}

function githubWebhookVerify(req, res, next) {
  const project = req.project;
  const signature = req.headers['x-hub-signature-256'];
  if (!verifyGitHubSignature(project.webhook_secret, req.rawBody, signature)) {
    return next(createError(401, 'INVALID_SIGNATURE', 'Invalid webhook signature'));
  }
  next();
}

function gitlabWebhookVerify(req, res, next) {
  const token = req.headers['x-gitlab-token'];
  if (token !== req.project.webhook_secret) {
    return next(createError(401, 'INVALID_TOKEN', 'Invalid GitLab webhook token'));
  }
  next();
}

module.exports = { githubWebhookVerify, gitlabWebhookVerify, verifyGitHubSignature };
