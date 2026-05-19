const db = require('../../db/client');
const { pipelineQueue } = require('../client');
const github = require('../../services/githubAdapter');
const gitlab = require('../../services/gitlabAdapter');
const jenkins = require('../../services/jenkinsAdapter');
const { detectAndSaveAlerts } = require('../../services/flakyDetector');

async function upsertPipelineRun(projectId, provider, parsed, rawPayload) {
  const { rows } = await db.query(
    `INSERT INTO pipeline_runs (
       project_id, external_id, provider, branch, commit_sha, commit_message,
       triggered_by, status, started_at, finished_at, raw_payload
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (project_id, external_id) DO UPDATE SET
       status = EXCLUDED.status,
       branch = EXCLUDED.branch,
       commit_sha = EXCLUDED.commit_sha,
       commit_message = EXCLUDED.commit_message,
       triggered_by = EXCLUDED.triggered_by,
       started_at = COALESCE(EXCLUDED.started_at, pipeline_runs.started_at),
       finished_at = COALESCE(EXCLUDED.finished_at, pipeline_runs.finished_at),
       raw_payload = EXCLUDED.raw_payload
     RETURNING id`,
    [
      projectId,
      parsed.external_id,
      provider,
      parsed.branch,
      parsed.commit_sha,
      parsed.commit_message,
      parsed.triggered_by,
      parsed.status,
      parsed.started_at,
      parsed.finished_at,
      JSON.stringify(rawPayload),
    ]
  );
  return rows[0].id;
}

async function insertStep(projectId, runId, step) {
  await db.query(
    `INSERT INTO pipeline_steps (run_id, project_id, name, status, started_at, finished_at, duration_secs)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [projectId, runId, step.name, step.status, step.started_at, step.finished_at, step.duration_secs]
  );
}

async function insertTests(projectId, runId, tests) {
  for (const t of tests) {
    await db.query(
      `INSERT INTO test_results (run_id, project_id, suite, test_name, status, duration_ms, error_message)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [projectId, runId, t.suite, t.test_name, t.status, t.duration_ms, t.error_message]
    );
  }
}

async function findRunByExternalId(projectId, externalId) {
  const { rows } = await db.query(
    'SELECT id FROM pipeline_runs WHERE project_id = $1 AND external_id = $2',
    [projectId, externalId]
  );
  return rows[0]?.id || null;
}

async function processGitHub(job) {
  const { event, payload, projectId } = job.data;

  if (event === 'workflow_run') {
    const parsed = github.parseWorkflowRun(payload);
    await upsertPipelineRun(projectId, 'github', parsed, payload);
    if (parsed.status === 'success' || parsed.status === 'failed') {
      await detectAndSaveAlerts(projectId);
    }
  } else if (event === 'check_run') {
    const step = github.parseCheckRun(payload);
    let runId = null;
    if (step.external_run_id) {
      runId = await findRunByExternalId(projectId, step.external_run_id);
    }
    if (!runId) {
      const { rows } = await db.query(
        `SELECT id FROM pipeline_runs WHERE project_id = $1 ORDER BY created_at DESC LIMIT 1`,
        [projectId]
      );
      runId = rows[0]?.id;
    }
    if (runId) {
      await insertStep(projectId, runId, step);
      const tests = github.parseTestResultsFromCheck(payload);
      if (tests.length) await insertTests(projectId, runId, tests);
    }
  }
}

async function processGitLab(job) {
  const { event, payload, projectId } = job.data;
  const objKind = payload.object_kind || event;

  if (objKind === 'pipeline' || event === 'pipeline') {
    const parsed = gitlab.parsePipeline(payload);
    await upsertPipelineRun(projectId, 'gitlab', parsed, payload);
    if (parsed.status === 'success' || parsed.status === 'failed') {
      await detectAndSaveAlerts(projectId);
    }
  } else if (objKind === 'build' || event === 'job') {
    const step = gitlab.parseJob(payload);
    const runId = await findRunByExternalId(projectId, step.external_run_id);
    if (runId) await insertStep(projectId, runId, step);
  }
}

async function processJenkins(job) {
  const { payload, projectId } = job.data;

  if (payload.build) {
    const parsed = jenkins.parseBuild(payload);
    await upsertPipelineRun(projectId, 'jenkins', parsed, payload);
    if (parsed.status === 'success' || parsed.status === 'failed') {
      await detectAndSaveAlerts(projectId);
    }
  } else if (payload.name && payload.durationMillis !== undefined) {
    const step = jenkins.parseStage(payload);
    const runId = await findRunByExternalId(projectId, step.external_run_id);
    if (runId) await insertStep(projectId, runId, step);
  }
}

function startPipelineWorker() {
  pipelineQueue.process(async (job) => {
    const { type } = job.data;
    console.log(`Processing ${type} webhook job ${job.id}`);

    switch (type) {
      case 'github':
        await processGitHub(job);
        break;
      case 'gitlab':
        await processGitLab(job);
        break;
      case 'jenkins':
        await processJenkins(job);
        break;
      default:
        console.warn('Unknown webhook type:', type);
    }
  });

  pipelineQueue.on('failed', (job, err) => {
    console.error(`Job ${job.id} failed:`, err.message);
  });

  console.log('Pipeline worker started');
}

module.exports = { startPipelineWorker };
