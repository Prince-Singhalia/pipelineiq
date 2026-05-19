# PipelineIQ

> The first CI/CD intelligence layer that detects flaky tests, tracks pipeline costs,
> and gives you actionable insights — for any CI system.

## Quick Start

```bash
git clone https://github.com/yourusername/pipelineiq
cd pipelineiq
cp .env.example .env
docker compose up -d
docker exec pipelineiq-backend-1 node src/db/seed.js
```

**Windows:** `.\scripts\start.ps1` then open http://localhost

Demo login: `demo@pipelineiq.dev` / `demo1234`

Webhook URLs: `.\scripts\show-webhooks.ps1` · Full GitHub guide: [GITHUB_SETUP.md](GITHUB_SETUP.md)

## Connecting GitHub Actions

1. Create a project in PipelineIQ → copy your webhook URL + secret
2. In your GitHub repo: Settings → Webhooks → Add webhook
3. Paste the URL, paste the secret, select events:
   - Workflow runs
   - Check runs
   - Check suites
4. Push a commit — watch data appear in PipelineIQ

## What PipelineIQ Detects

- **Flaky tests**: Tests that both pass and fail across recent runs
- **Duration regressions**: When a pipeline suddenly gets slower
- **High failure rates**: Branches or steps failing more than usual
- **CI cost**: Dollar cost of developer time spent waiting for CI

## Demo Data

```bash
docker exec -it pipelineiq-backend-1 node src/db/seed.js
```

Login: `demo@pipelineiq.dev` / `demo1234`
