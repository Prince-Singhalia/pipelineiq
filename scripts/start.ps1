# Start PipelineIQ (Windows)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

if (-not (Test-Path .env)) {
  Copy-Item .env.example .env
  Write-Host "Created .env from .env.example"
}

docker compose up -d --build
Write-Host "Waiting for backend..."
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
  try {
    $h = Invoke-RestMethod -Uri "http://localhost/api/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"x","password":"x"}' -ErrorAction SilentlyContinue
  } catch {
    if ($_.Exception.Response.StatusCode -eq 401) { $ready = $true; break }
  }
  Start-Sleep -Seconds 2
}

$count = docker exec pipelineiq-postgres-1 psql -U pipelineiq -d pipelineiq -t -A -c "SELECT COUNT(*) FROM users;" 2>$null
if ($count -eq "0" -or $count -eq "") {
  Write-Host "Seeding demo data..."
  docker exec pipelineiq-backend-1 node src/db/seed.js
}

& "$PSScriptRoot\urls.ps1"
& "$PSScriptRoot\show-webhooks.ps1"
