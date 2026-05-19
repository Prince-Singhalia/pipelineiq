function mapPipelineStatus(status) {
  const map = {
    created: 'queued',
    waiting_for_resource: 'queued',
    preparing: 'queued',
    pending: 'queued',
    running: 'running',
    success: 'success',
    failed: 'failed',
    canceled: 'cancelled',
    cancelled: 'cancelled',
    skipped: 'cancelled',
  };
  return map[status] || 'unknown';
}

function mapJobStatus(status) {
  const map = {
    success: 'success',
    failed: 'failed',
    canceled: 'cancelled',
    cancelled: 'cancelled',
    skipped: 'skipped',
  };
  return map[status] || 'unknown';
}

function parsePipeline(payload) {
  const attrs = payload.object_attributes || payload;
  return {
    external_id: String(attrs.id),
    branch: attrs.ref?.replace('refs/heads/', '') || attrs.ref || 'unknown',
    commit_sha: attrs.sha || null,
    commit_message: attrs.commit?.message || null,
    triggered_by: attrs.user?.username || payload.user?.username || null,
    status: mapPipelineStatus(attrs.status),
    started_at: attrs.started_at || attrs.created_at || null,
    finished_at: attrs.finished_at || null,
  };
}

function parseJob(payload) {
  const attrs = payload.object_attributes || payload;
  return {
    name: attrs.name || attrs.stage || 'job',
    status: mapJobStatus(attrs.status),
    started_at: attrs.started_at || null,
    finished_at: attrs.finished_at || null,
    external_run_id: String(attrs.pipeline_id || attrs.pipeline?.id || ''),
    duration_secs: attrs.duration || null,
  };
}

module.exports = { parsePipeline, parseJob, mapPipelineStatus };
