require('dotenv').config();

const bcrypt = require('bcryptjs');
const { nanoid } = require('nanoid');
const db = require('./client');

const FLAKY_TESTS = [
  'auth/login should return token',
  'api/users pagination',
  'checkout/payment stripe mock',
  'notifications/email delivery',
  'search/full-text index',
  'uploads/large file chunking',
  'cache/redis invalidation',
  'webhooks/signature verification',
];

const STEPS = ['checkout', 'install', 'lint', 'test', 'build', 'deploy'];
const STEP_DURATIONS = [30, 90, 60, 180, 120, 40];

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function normalDuration(mean = 420, std = 80) {
  const u1 = Math.random();
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(120, Math.round(mean + z * std));
}

async function seed() {
  console.log('Seeding database...');

  const passwordHash = await bcrypt.hash('demo1234', 12);
  let userId;

  const { rows: existingUsers } = await db.query(
    "SELECT id FROM users WHERE email = 'demo@pipelineiq.dev'"
  );

  if (existingUsers.length) {
    userId = existingUsers[0].id;
    console.log('Demo user exists, reusing');
  } else {
    const { rows } = await db.query(
      `INSERT INTO users (email, password, name) VALUES ($1,$2,$3) RETURNING id`,
      ['demo@pipelineiq.dev', passwordHash, 'Demo User']
    );
    userId = rows[0].id;
    console.log('Created demo user');
  }

  const projects = [
    { name: 'acme-api', provider: 'github', repo_url: 'https://github.com/acme/api' },
    { name: 'acme-web', provider: 'gitlab', repo_url: 'https://gitlab.com/acme/web' },
  ];

  const projectIds = [];

  for (const p of projects) {
    const token = nanoid(24);
    const secret = nanoid(32);
    const { rows: existing } = await db.query(
      'SELECT id FROM projects WHERE user_id = $1 AND name = $2',
      [userId, p.name]
    );

    if (existing.length) {
      projectIds.push(existing[0].id);
      continue;
    }

    const { rows } = await db.query(
      `INSERT INTO projects (user_id, name, provider, repo_url, webhook_secret, webhook_token, hourly_rate, team_size, report_slug, report_enabled)
       VALUES ($1,$2,$3,$4,$5,$6,50,6,$7,TRUE) RETURNING id`,
      [userId, p.name, p.provider, p.repo_url, secret, token, nanoid(12)]
    );
    projectIds.push(rows[0].id);
  }

  console.log(`Seeding ${projectIds.length} projects...`);

  for (const projectId of projectIds) {
    const { rows: runCount } = await db.query(
      'SELECT COUNT(*) FROM pipeline_runs WHERE project_id = $1',
      [projectId]
    );
    if (parseInt(runCount[0].count, 10) > 50) {
      console.log(`Project ${projectId} already seeded, skipping`);
      continue;
    }

    const branches = ['main', 'develop', 'feature/auth', 'fix/flaky-tests'];
    const runsPerDay = 1;

    for (let day = 90; day >= 0; day--) {
      const runsToday = randomBetween(0, 2);
      for (let r = 0; r < runsToday; r++) {
        const startedAt = new Date();
        startedAt.setDate(startedAt.getDate() - day);
        startedAt.setHours(randomBetween(8, 20), randomBetween(0, 59), 0, 0);

        const isSuccess = Math.random() < 0.78;
        const duration = normalDuration();
        const finishedAt = new Date(startedAt.getTime() + duration * 1000);
        const branch = branches[randomBetween(0, branches.length - 1)];
        const externalId = `seed-${projectId.slice(0, 8)}-${day}-${r}-${Date.now()}`;

        const { rows: runRows } = await db.query(
          `INSERT INTO pipeline_runs (
             project_id, external_id, provider, branch, commit_sha, commit_message,
             triggered_by, status, started_at, finished_at
           ) VALUES ($1,$2,'github',$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
          [
            projectId,
            externalId,
            branch,
            Math.random().toString(16).slice(2, 10),
            `commit on day -${day}`,
            'demo-user',
            isSuccess ? 'success' : 'failed',
            startedAt.toISOString(),
            finishedAt.toISOString(),
          ]
        );
        const runId = runRows[0].id;

        let stepStart = new Date(startedAt);
        for (let si = 0; si < STEPS.length; si++) {
          const stepDur = STEP_DURATIONS[si] + randomBetween(-10, 30);
          const stepEnd = new Date(stepStart.getTime() + stepDur * 1000);
          const stepFailed = !isSuccess && si === 3;
          await db.query(
            `INSERT INTO pipeline_steps (run_id, project_id, name, status, started_at, finished_at, duration_secs)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [
              runId,
              projectId,
              STEPS[si],
              stepFailed ? 'failed' : 'success',
              stepStart.toISOString(),
              stepEnd.toISOString(),
              stepDur,
            ]
          );
          stepStart = stepEnd;
        }

        for (let t = 0; t < 150; t++) {
          const testName = `test/suite-${Math.floor(t / 10)}/case-${t}`;
          let status = 'passed';
          const flaky = FLAKY_TESTS.find((ft) => testName.includes(ft.split('/')[0]) || t < 8);
          if (t < 8) {
            const flakyName = FLAKY_TESTS[t];
            status = Math.random() < 0.35 ? 'failed' : 'passed';
            await db.query(
              `INSERT INTO test_results (run_id, project_id, suite, test_name, status, duration_ms)
               VALUES ($1,$2,'integration',$3,$4,$5)`,
              [runId, projectId, flakyName, status, randomBetween(50, 2000)]
            );
          } else {
            if (!isSuccess && Math.random() < 0.05) status = 'failed';
            await db.query(
              `INSERT INTO test_results (run_id, project_id, suite, test_name, status, duration_ms)
               VALUES ($1,$2,'unit',$3,$4,$5)`,
              [runId, projectId, testName, status, randomBetween(10, 500)]
            );
          }
        }
      }
    }

    const { detectAndSaveAlerts } = require('../services/flakyDetector');
    await detectAndSaveAlerts(projectId, 90);
    console.log(`Seeded project ${projectId}`);
  }

  console.log('Seed complete!');
  console.log('Login: demo@pipelineiq.dev / demo1234');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
