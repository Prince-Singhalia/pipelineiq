# Print webhook URLs for demo projects (run after seed)
docker exec pipelineiq-postgres-1 psql -U pipelineiq -d pipelineiq -t -A -F "|" -c "
  SELECT name, provider, webhook_token, webhook_secret
  FROM projects ORDER BY name;
" | ForEach-Object {
  if ($_ -match "^(.+)\|(.+)\|(.+)\|(.+)$") {
    $name, $provider, $token, $secret = $Matches[1..4]
    Write-Host ""
    Write-Host "Project: $name ($provider)"
    Write-Host "  Webhook URL:    http://localhost/webhooks/$provider/$token"
    Write-Host "  Webhook Secret: $secret"
  }
}
