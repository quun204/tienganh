param(
    [switch]$KeepAlive
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$LogsDir = Join-Path $Root "logs"
New-Item -ItemType Directory -Force -Path $LogsDir | Out-Null

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  LinguaForge - Microservices + MVC + Gemini AI Launcher" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$VenvPython = Join-Path $Root "services\ai-local-service\.venv\Scripts\python.exe"
if (-not (Test-Path $VenvPython)) {
    Write-Host "[!] Python .venv not found. Creating Gemini AI environment..." -ForegroundColor Yellow
    python -m venv (Join-Path $Root "services\ai-local-service\.venv")
    & (Join-Path $Root "services\ai-local-service\.venv\Scripts\python.exe") -m pip install -r (Join-Path $Root "services\ai-local-service\requirements.txt")
}

$Services = @(
    @{
        Name = "gemini-ai-service"
        Port = 5001
        Cwd  = Join-Path $Root "services\ai-local-service"
        Exe  = $VenvPython
        Args = @("-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "5001")
    },
    @{
        Name = "listening-service"
        Port = 4001
        Cwd  = Join-Path $Root "services\listening-service"
        Exe  = "node"
        Args = @("--no-warnings", "src/server.js")
    },
    @{
        Name = "vocab-service"
        Port = 4002
        Cwd  = Join-Path $Root "services\vocab-service"
        Exe  = "node"
        Args = @("--no-warnings", "src/server.js")
    },
    @{
        Name = "skills-service"
        Port = 4003
        Cwd  = Join-Path $Root "services\skills-service"
        Exe  = "node"
        Args = @("--no-warnings", "src/server.js")
    },
    @{
        Name = "toeic-service"
        Port = 4004
        Cwd  = Join-Path $Root "services\toeic-service"
        Exe  = "node"
        Args = @("--no-warnings", "src/server.js")
    },
    @{
        Name = "api-gateway"
        Port = 4000
        Cwd  = Join-Path $Root "services\api-gateway"
        Exe  = "node"
        Args = @("--no-warnings", "src/server.js")
    },
    @{
        Name = "frontend"
        Port = 5173
        Cwd  = Join-Path $Root "frontend"
        Exe  = "cmd.exe"
        Args = @("/c", "npm run dev")
    }
)

$Pids = @()
$Procs = @()
foreach ($svc in $Services) {
    $outLog = Join-Path $LogsDir "$($svc.Name).out.log"
    $errLog = Join-Path $LogsDir "$($svc.Name).err.log"
    Write-Host "  [+] Starting $($svc.Name) on port $($svc.Port)..." -ForegroundColor Green
    $proc = Start-Process -FilePath $svc.Exe `
        -ArgumentList $svc.Args `
        -WorkingDirectory $svc.Cwd `
        -RedirectStandardOutput $outLog `
        -RedirectStandardError $errLog `
        -WindowStyle Hidden `
        -PassThru
    $Pids += @{ Name = $svc.Name; Port = $svc.Port; Pid = $proc.Id }
    $Procs += $proc
}

$Pids | ConvertTo-Json | Set-Content (Join-Path $LogsDir "pids.json") -Encoding UTF8

# Wait up to 20s for Gateway and AI Local Service to be ready
$ready = $false
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 1
    try {
        $resp = Invoke-RestMethod -Uri "http://127.0.0.1:4000/api/services/status" -TimeoutSec 2
        if ($resp.success -and $resp.data.onlineCount -eq $resp.data.totalCount) {
            $ready = $true
            break
        }
    } catch {}
}

Write-Host ""
if ($ready) {
    Write-Host "All 5 microservices + frontend are ONLINE!" -ForegroundColor Green
} else {
    Write-Host "Services started (some may still be warming up). Check logs/ for details." -ForegroundColor Yellow
}
Write-Host "  -> Learning Studio UI:  http://127.0.0.1:5173" -ForegroundColor White
Write-Host "  -> API Gateway Status:  http://127.0.0.1:4000/api/services/status" -ForegroundColor Gray
Write-Host "  -> Gemini AI API Docs:  http://127.0.0.1:5001/docs" -ForegroundColor Gray
Write-Host ""
Write-Host "To stop all services, run: .\stop-all.ps1" -ForegroundColor Yellow

if ($KeepAlive) {
    Write-Host "Running in KeepAlive mode. Press Ctrl+C to stop..." -ForegroundColor DarkGray
    try {
        while ($true) { Start-Sleep -Seconds 5 }
    } finally {
        & (Join-Path $Root "stop-all.ps1")
    }
}
