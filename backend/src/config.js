module.exports = {
  port:         process.env.PORT         || 4000,
  nodeEnv:      process.env.NODE_ENV     || 'development',
  databaseUrl:  process.env.DATABASE_URL || 'postgresql://pipelineiq:secret@postgres:5432/pipelineiq',
  redisUrl:     process.env.REDIS_URL    || 'redis://redis:6379',
  jwtSecret:    process.env.JWT_SECRET   || 'change-me-in-production',
  jwtExpiry:    process.env.JWT_EXPIRY   || '7d',
  frontendUrl:  process.env.FRONTEND_URL || 'http://localhost:3000',
};
