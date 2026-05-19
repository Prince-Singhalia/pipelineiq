# GitHub Setup for PipelineIQ

## 1. Push this repo to GitHub

```powershell
cd D:\Projects\pipelineiq
git init
git add .
git commit -m "Initial PipelineIQ MVP"
gh repo create pipelineiq --public --source=. --push
```

Or create a repo on https://github.com/new then:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/pipelineiq.git
git push -u origin main
```

## 2. Run PipelineIQ locally

```powershell
cp .env.example .env
docker compose down -v
docker compose up -d --build
docker exec -it pipelineiq-backend-1 node src/db/seed.js
```

Open http://localhost and sign in with `demo@pipelineiq.dev` / `demo1234`.

## 3. Create a project and get webhook credentials

1. Log in → **New Project** → name it (e.g. `my-app`) → provider **GitHub**
2. Open the project → **Settings** tab
3. Copy **Webhook URL** and **Webhook Secret**

Example URL shape:

```
http://localhost/webhooks/github/AbCdEf1234567890...
```

For production, replace `localhost` with your public domain (and use HTTPS).

## 4. Add webhook to your GitHub repository

1. Go to your repo on GitHub → **Settings** → **Webhooks** → **Add webhook**
2. **Payload URL**: paste the Webhook URL from PipelineIQ Settings
3. **Content type**: `application/json`
4. **Secret**: paste the Webhook Secret from PipelineIQ Settings
5. **Which events?** → select individual events:
   - Workflow runs
   - Check runs
   - Check suites
6. **Active**: checked → **Add webhook**

## 5. Test it

Push a commit or re-run a workflow. In PipelineIQ, open your project → **Overview** to see runs appear.

## Notes

- **Local dev only**: GitHub cannot reach `localhost`. Use [ngrok](https://ngrok.com/) or deploy to a server for real GitHub webhooks:
  ```powershell
  ngrok http 80
  ```
  Then use `https://YOUR-ID.ngrok-free.app/webhooks/github/YOUR_TOKEN` as the Payload URL.

- **Regenerate secret**: Project Settings → regenerate if the secret is compromised.

- **Do not commit** `.env` — it contains `JWT_SECRET` and `DB_PASSWORD`.
