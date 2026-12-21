[CmdletBinding()]
param(
    [string]$InstallPath = "$env:USERPROFILE\RAO-JARVIS"
)

$ErrorActionPreference = "Stop"
$RepoUrl = "https://github.com/roufatmansoor2001-maker/rao-command-center.git"
$Branch = "rebuild/librechat-foundation"

function Stop-WithHelp([string]$Message) {
    Write-Host ""
    Write-Host $Message -ForegroundColor Red
    Write-Host "Install the missing prerequisite, then run this script again." -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "RAO JARVIS - Windows 11 local installer" -ForegroundColor Cyan
Write-Host "This installs the private local foundation on this PC. It does not publish it to the internet."

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Stop-WithHelp "Git for Windows is not installed."
}
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Stop-WithHelp "Docker Desktop is not installed or Docker CLI is not on PATH."
}

$programFilesX86 = [Environment]::GetEnvironmentVariable("ProgramFiles(x86)")
$bashCandidates = @(
    "$env:ProgramFiles\Git\bin\bash.exe",
    "$programFilesX86\Git\bin\bash.exe"
)
$GitBash = $bashCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $GitBash) {
    Stop-WithHelp "Git Bash was not found. Reinstall Git for Windows with Git Bash enabled."
}

$dockerDesktop = "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe"
if (Test-Path $dockerDesktop) {
    $dockerProcess = Get-Process "Docker Desktop" -ErrorAction SilentlyContinue
    if (-not $dockerProcess) {
        Write-Host "Starting Docker Desktop..."
        Start-Process $dockerDesktop
    }
}

$ready = $false
for ($i = 0; $i -lt 60; $i++) {
    docker info *> $null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    Start-Sleep -Seconds 5
}
if (-not $ready) {
    Stop-WithHelp "Docker Engine did not become ready. Open Docker Desktop, enable the WSL 2 engine, and retry."
}

if (Test-Path (Join-Path $InstallPath ".git")) {
    Write-Host "Existing checkout found. Updating the dedicated rebuild branch..."
    git -C $InstallPath fetch origin $Branch
    if ($LASTEXITCODE -ne 0) { Stop-WithHelp "Could not fetch the rebuild branch." }
    git -C $InstallPath checkout $Branch
    if ($LASTEXITCODE -ne 0) { Stop-WithHelp "Could not switch to the rebuild branch." }
    git -C $InstallPath pull --ff-only origin $Branch
    if ($LASTEXITCODE -ne 0) { Stop-WithHelp "Could not fast-forward the local checkout. No files were force-overwritten." }
} elseif (Test-Path $InstallPath) {
    Stop-WithHelp "The install path exists but is not a Git checkout. Choose another -InstallPath."
} else {
    $parentDir = Split-Path -Parent $InstallPath
    New-Item -ItemType Directory -Force -Path $parentDir | Out-Null
    git clone --branch $Branch --recurse-submodules $RepoUrl $InstallPath
    if ($LASTEXITCODE -ne 0) { Stop-WithHelp "Repository clone failed." }
}

Push-Location $InstallPath
try {
    & $GitBash -lc "./deploy/librechat/prepare.sh && cd vendor/LibreChat && docker compose config --quiet"
    if ($LASTEXITCODE -ne 0) {
        Stop-WithHelp "Local preparation or Compose validation failed. Containers were not started."
    }

    Write-Host ""
    Write-Host "Starting the local RAO JARVIS foundation. The first build may take several minutes..." -ForegroundColor Cyan
    & $GitBash -lc "cd vendor/LibreChat && docker compose up -d --build"
    if ($LASTEXITCODE -ne 0) {
        Stop-WithHelp "The containers did not start successfully. Review the Docker Desktop logs."
    }
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "Local foundation started." -ForegroundColor Green
Write-Host "Open http://localhost:3080 on this PC and complete the first-user setup."
Write-Host "Do not share this address publicly. Do not add company records until access controls and backups are reviewed."
Write-Host "No AI model provider is configured yet; live AI responses require a provider you choose."
Write-Host "For iPhone access, use a private VPN such as Tailscale; do not open router ports."
