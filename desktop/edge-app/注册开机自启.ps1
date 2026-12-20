# Register the silent backend autostart task for Youtube_AI.
# The task runs javaw.exe at user logon (GUI process, no console window)
# and restarts the backend up to 3 times if it crashes.
$ErrorActionPreference = 'Stop'

$base = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = (Resolve-Path (Join-Path $base '..\..')).Path
$jar = Join-Path $root 'backend\target\Youtube-0.0.1-SNAPSHOT.jar'
if (-not (Test-Path $jar)) { throw "Backend jar not found: $jar (run the Maven package first)" }

$javaw = $null
$cmd = Get-Command javaw.exe -ErrorAction SilentlyContinue
if ($cmd) { $javaw = $cmd.Source }
if (-not $javaw) {
    $cand = Get-ChildItem 'C:\Program Files\Java\*\bin\javaw.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($cand) { $javaw = $cand.FullName }
}
if (-not $javaw) { throw 'javaw.exe not found. Install JDK 21/24 first.' }

$dist = (Join-Path $root 'frontend\dist') -replace '\\', '/'
$log = (Join-Path $base 'backend.log') -replace '\\', '/'
$arg = '-jar "' + $jar + '" --spring.web.resources.static-locations=file:' + $dist + '/,classpath:/static/ --logging.file.name=' + $log

$action = New-ScheduledTaskAction -Execute $javaw -Argument $arg -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
$trigger.Delay = 'PT15S'
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -Hidden `
    -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew `
    -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)

Register-ScheduledTask -TaskName 'YoutubeAI-Backend' -Action $action -Trigger $trigger -Settings $settings -RunLevel Limited -Force | Out-Null

Write-Host "Registered scheduled task 'YoutubeAI-Backend'"
Write-Host "  javaw : $javaw"
Write-Host "  start : schtasks /run /tn YoutubeAI-Backend"
Write-Host "Next   : run 创建桌面快捷方式.vbs once to (re)create the desktop shortcut."
