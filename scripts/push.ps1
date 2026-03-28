# Push current branch to origin (default: main).
# Usage: .\scripts\push.ps1 -Message "feat: something"
param(
    [string]$Message = "chore: update",
    [string]$Branch = "main"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path .git)) {
    Write-Error "Not a git repository. Run: git init && git branch -M main"
}

git add -A
$status = git status --porcelain
if (-not $status) {
    Write-Host "Nothing to commit."
} else {
    git commit -m $Message
}

$current = git rev-parse --abbrev-ref HEAD
if ($current -ne $Branch) {
    Write-Host "Current branch is $current (not $Branch). Pushing $current..."
    git push -u origin $current
} else {
    git push -u origin $Branch
}

Write-Host "Done."
