const Queue  = require('bull');
const config = require('../config');

const pipelineQueue = new Queue('pipeline-events', config.redisUrl, {
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

module.exports = { pipelineQueue };
