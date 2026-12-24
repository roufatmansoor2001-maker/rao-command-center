param(
    [string]$Model = "qwen2.5:3b",
    [int]$Port = 8000
)

$ErrorActionPreference = "Stop"
$ServerDir = $PSScriptRoot
$VenvPython = Join-Path $ServerDir ".venv\Scripts\python.exe"

Write-Host "RAO AI LAB - local Ollama runtime" -ForegroundColor Cyan

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    throw "Python 3.11+ is required. Install Python, then run this script again."
}
$pythonVersion = & python -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')"
if ([version]$pythonVersion -lt [version]"3.11") {
    throw "Python 3.11+ is required. Found $pythonVersion."
}

if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) {
    throw "Ollama is not installed. Install Ollama for Windows, start it, then run this script again."
}

try {
    $ollama = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 3
} catch {
    throw "Ollama is not responding at 127.0.0.1:11434. Start the Ollama app and retry."
}

$installed = @($ollama.models | ForEach-Object { $_.name })
if ($installed -notcontains $Model) {
    Write-Host "Model '$Model' is not installed." -ForegroundColor Yellow
    Write-Host "Run this command, wait for the download, then rerun this script:"
    Write-Host "  ollama pull $Model" -ForegroundColor White
    exit 2
}

if (-not (Test-Path $VenvPython)) {
    & python -m venv (Join-Path $ServerDir ".venv")
}
& $VenvPython -m pip install --upgrade pip
& $VenvPython -m pip install -e "$ServerDir[dev]"

# All seven RAO agents use the same local model by default.
$env:RAO_AGENT_PROVIDER_JARVIS = "openai_compatible"
$env:RAO_AGENT_PROVIDER_STRATEGOS = "openai_compatible"
$env:RAO_AGENT_PROVIDER_DEVILS_ADVOCATE = "openai_compatible"
$env:RAO_AGENT_PROVIDER_TAX_EATER = "openai_compatible"
$env:RAO_AGENT_PROVIDER_MONEY_MANAGER = "openai_compatible"
$env:RAO_AGENT_PROVIDER_PROFIT_HUNTER = "openai_compatible"
$env:RAO_AGENT_PROVIDER_SECURITY = "openai_compatible"
$env:OPENAI_COMPATIBLE_BASE_URL = "http://127.0.0.1:11434/v1/chat/completions"
$env:OPENAI_COMPATIBLE_MODEL = $Model
$env:OPENAI_COMPATIBLE_API_KEY = ""
$env:RAO_API_TOKEN = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
$env:RAO_ENV = "development"
$env:RAO_ALLOWED_ORIGINS = "https://roufatmansoor2001-maker.github.io,http://localhost:8000,http://127.0.0.1:8000"

Write-Host ""
Write-Host "Local model: $Model" -ForegroundColor Green
Write-Host "Backend: http://127.0.0.1:$Port" -ForegroundColor Green
Write-Host "Health:   http://127.0.0.1:$Port/health"
Write-Host "Open the RAO Command Center, set backend URL to http://127.0.0.1:$Port, and paste this session token:"
Write-Host $env:RAO_API_TOKEN -ForegroundColor Yellow
Write-Host ""
Write-Host "Keep this window open while using the local AI Lab. Press Ctrl+C to stop it."
Push-Location $ServerDir
try {
    & $VenvPython -m uvicorn app.main:app --host 127.0.0.1 --port $Port
} finally {
    Pop-Location
}