# Idempotent, windowless local Redis starter (all paths on E: drive).
# Starts E:\Redis\Redis-8.10.2-Windows-x64-msys2\redis-server.exe only if 6379 is not listening.
$ErrorActionPreference = 'Stop'

$base     = Split-Path -Parent $MyInvocation.MyCommand.Path
$redisDir = 'E:\Redis\Redis-8.10.2-Windows-x64-msys2'
$exe      = Join-Path $redisDir 'redis-server.exe'
$conf     = Join-Path $redisDir 'redis.conf'
$log      = Join-Path $base 'redis.log'
$appLog   = Join-Path $base 'launch.log'

function Log-Line([string]$msg) {
    try { Add-Content -Path $appLog -Value ((Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + '  [Redis] ' + $msg) -Encoding UTF8 } catch {}
}

function Test-Redis([int]$port = 6379) {
    try {
        $c = New-Object Net.Sockets.TcpClient('127.0.0.1', $port)
        $c.Close()
        return $true
    } catch { return $false }
}

if (Test-Redis) {
    Log-Line 'already running on 127.0.0.1:6379'
    exit 0
}
if (-not (Test-Path $exe)) {
    Log-Line "ERROR executable not found: $exe"
    exit 1
}

Start-Process -FilePath $exe `
    -ArgumentList @('redis.conf', '--logfile', $log, '--dir', $redisDir) `
    -WorkingDirectory $redisDir `
    -WindowStyle Hidden | Out-Null

for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 400
    if (Test-Redis) {
        Log-Line 'started hidden, listening on 127.0.0.1:6379'
        exit 0
    }
}
Log-Line "ERROR Redis did not respond within 12s, see $log"
exit 1
