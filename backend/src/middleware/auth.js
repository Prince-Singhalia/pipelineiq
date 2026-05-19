const jwt    = require('jsonwebtoken');
const config = require('../config');
const { createError } = require('./errorHandler');

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(createError(401, 'UNAUTHORIZED', 'Authentication required'));
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch {
    next(createError(401, 'INVALID_TOKEN', 'Invalid or expired token'));
  }
}

module.exports = { authMiddleware };
