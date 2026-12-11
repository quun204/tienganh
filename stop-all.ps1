$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$PidFile = Join-Path $Root "logs\pids.json"

if (Test-Path $PidFile) {
    $entries = Get-Content $PidFile -Raw | ConvertFrom-Json
    foreach ($item in $entries) {
        try {
            Stop-Process -Id $item.Pid -Force -ErrorAction SilentlyContinue
            Write-Host "  [-] Stopped $($item.Name) (PID $($item.Pid))" -ForegroundColor Yellow
        } catch {}
    }
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}

foreach ($port in @(5173, 4000, 4001, 4002, 4003, 4004, 5001)) {
    try {
        $conns = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
        foreach ($c in $conns) {
            if ($c.OwningProcess -gt 0) {
                Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
            }
        }
    } catch {}
}

Write-Host "All microservices stopped." -ForegroundColor Green
