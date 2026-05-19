function mapBuildStatus(result) {
  if (!result) return 'running';
  const map = {
    SUCCESS: 'success',
    FAILURE: 'failed',
    UNSTABLE: 'failed',
    ABORTED: 'cancelled',
    NOT_BUILT: 'cancelled',
  };
  return map[result] || 'unknown';
}

function parseBuild(payload) {
  const build = payload.build || payload;
  return {
    external_id: String(build.number || build.id),
    branch: build.scm?.branch?.[0]?.name || build.parameters?.BRANCH_NAME || 'main',
    commit_sha: build.scm?.commit || null,
    commit_message: build.changeSet?.items?.[0]?.msg || null,
    triggered_by: build.causes?.[0]?.userId || build.causes?.[0]?.shortDescription || null,
    status: mapBuildStatus(build.result),
    started_at: build.timestamp ? new Date(build.timestamp).toISOString() : null,
    finished_at: build.result ? new Date(build.timestamp + (build.duration || 0)).toISOString() : null,
  };
}

function parseStage(payload) {
  const stage = payload;
  return {
    name: stage.name || stage.stageName || 'stage',
    status: stage.status === 'SUCCESS' ? 'success' : stage.status === 'FAILED' ? 'failed' : 'unknown',
    started_at: stage.startTimeMillis ? new Date(stage.startTimeMillis).toISOString() : null,
    finished_at: stage.durationMillis
      ? new Date(stage.startTimeMillis + stage.durationMillis).toISOString()
      : null,
    external_run_id: String(stage.build?.number || stage.buildNumber || ''),
    duration_secs: stage.durationMillis ? Math.round(stage.durationMillis / 1000) : null,
  };
}

module.exports = { parseBuild, parseStage };
