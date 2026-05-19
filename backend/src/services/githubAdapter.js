function mapWorkflowStatus(payload) {
  const { status, conclusion } = payload;
  if (status === 'queued') return 'queued';
  if (status === 'in_progress') return 'running';
  if (status === 'completed') {
    if (conclusion === 'success') return 'success';
    if (conclusion === 'failure') return 'failed';
    if (conclusion === 'cancelled') return 'cancelled';
    return 'unknown';
  }
  return 'unknown';
}

function mapCheckStatus(payload) {
  const { status, conclusion } = payload;
  if (status === 'completed') {
    if (conclusion === 'success') return 'success';
    if (conclusion === 'failure' || conclusion === 'timed_out') return 'failed';
    if (conclusion === 'cancelled') return 'cancelled';
    if (conclusion === 'skipped') return 'skipped';
    return 'unknown';
  }
  return 'unknown';
}

function parseWorkflowRun(payload) {
  const run = payload.workflow_run || payload;
  return {
    external_id: String(run.id),
    branch: run.head_branch || 'unknown',
    commit_sha: run.head_sha || null,
    commit_message: run.head_commit?.message || null,
    triggered_by: run.actor?.login || run.triggering_actor?.login || null,
    status: mapWorkflowStatus(run),
    started_at: run.run_started_at || run.created_at || null,
    finished_at: run.updated_at && run.status === 'completed' ? run.updated_at : null,
  };
}

function parseCheckRun(payload) {
  const check = payload.check_run || payload;
  return {
    name: check.name,
    status: mapCheckStatus(check),
    started_at: check.started_at || null,
    finished_at: check.completed_at || null,
    external_run_id: check.check_suite?.id
      ? String(check.check_suite.id)
      : check.check_suite_id
        ? String(check.check_suite_id)
        : null,
    duration_secs: check.started_at && check.completed_at
      ? Math.round((new Date(check.completed_at) - new Date(check.started_at)) / 1000)
      : null,
  };
}

function parseTestResultsFromCheck(payload) {
  const check = payload.check_run || payload;
  const output = check.output;
  if (!output?.annotations?.length) return [];

  return output.annotations
    .filter((a) => a.title || a.message)
    .map((a, i) => ({
      suite: check.name || 'default',
      test_name: a.title || a.path || `annotation-${i}`,
      status: a.annotation_level === 'failure' ? 'failed' : 'passed',
      duration_ms: null,
      error_message: a.message || null,
    }));
}

module.exports = { parseWorkflowRun, parseCheckRun, parseTestResultsFromCheck, mapWorkflowStatus };
