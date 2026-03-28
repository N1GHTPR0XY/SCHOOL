# One-time: add GitHub remote (HTTPS or SSH URL).
# Usage: .\scripts\setup-github-remote.ps1 -RemoteUrl "https://github.com/you/csms.git"
param(
    [Parameter(Mandatory = $true)]
    [string]$RemoteUrl
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path .git)) {
    Write-Error "Run from repo root after git init."
}

$existing = git remote get-url origin 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "Remote 'origin' already set to: $existing"
    Write-Host "To change: git remote set-url origin $RemoteUrl"
    exit 0
}

git remote add origin $RemoteUrl
Write-Host "Added origin: $RemoteUrl"
Write-Host "Next: git push -u origin main"
