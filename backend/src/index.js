require('dotenv').config();

const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');

const config = require('./config');
const { migrate } = require('./db/migrate');
const { errorHandler } = require('./middleware/errorHandler');
const { startPipelineWorker } = require('./queue/workers/pipelineWorker');

const authRoutes      = require('./routes/auth');
const projectRoutes   = require('./routes/projects');
const pipelineRoutes  = require('./routes/pipelines');
const webhookRoutes   = require('./routes/webhooks');
const analyticsRoutes = require('./routes/analytics');
const { router: reportRoutes, publicRouter } = require('./routes/reports');

async function start() {
  await migrate();

  const app = express();

  app.use(helmet());
  app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
  app.use(cors({
    origin: config.nodeEnv === 'production' ? config.frontendUrl : true,
    credentials: true,
  }));

  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  app.use('/webhooks', webhookRoutes);

  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/pipelines', pipelineRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/public', publicRouter);

  app.use(errorHandler);

  startPipelineWorker();

  app.listen(config.port, () => {
    console.log(`PipelineIQ backend listening on port ${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
