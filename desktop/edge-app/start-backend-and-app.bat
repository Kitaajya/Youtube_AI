@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul

REM ============================================================
REM  Youtube_AI 桌面客户端 - Edge App Mode 启动器
REM  启动 Spring Boot 后端，然后用 Edge --app 打开无地址栏独立窗口
REM  参数 %1 = msedge.exe 完整路径（由 launch.vbs 传入）
REM ============================================================

set "EDGE=%~1"
if "%EDGE%"=="" set "EDGE=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

REM 本脚本在 desktop/edge-app/ 下，项目根目录往上两级
pushd "%~dp0..\.."
set "ROOT=%CD%"
popd

set "JAR=%ROOT%\backend\target\Youtube-0.0.1-SNAPSHOT.jar"
set "HOST=127.0.0.1"
set "PORT=8080"
set "URL=http://%HOST%:%PORT%/index.html"
set "APPDIR=%~dp0"
REM 用户数据与日志一律放在项目目录(E盘)，不写C盘
set "USERDATA=%ROOT%\desktop\edge-app\_browserdata"
set "LOG=%APPDIR%launch.log"

REM 清除可能继承的干扰变量
set "ELECTRON_RUN_AS_NODE="
set "ELECTRON_NO_ATTACH_CONSOLE="

echo ===== Youtube_AI launcher %date% %time% ===== > "%LOG%"
echo ROOT=%ROOT% >> "%LOG%"
echo JAR=%JAR% >> "%LOG%"
echo EDGE=%EDGE% >> "%LOG%"

REM ---------- 0. 先确保 E 盘本地 Redis 已运行（幂等、无黑框） ----------
if exist "%APPDIR%start-redis.ps1" (
  echo Ensuring Redis is running >> "%LOG%"
  powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "%APPDIR%start-redis.ps1"
)

REM 端口检测子程序用 powershell
set "READY=0"

REM ---------- 1. 后端是否已在运行 ----------
for /f %%r in ('powershell -NoProfile -Command "try{(New-Object Net.Sockets.TcpClient).Connect('%HOST%',%PORT%);'OK'}catch{'NO'}"') do set "PR=%%r"
if "%PR%"=="OK" (
  set "READY=1"
  echo Backend already running >> "%LOG%"
)

REM ---------- 1.5 源码比 jar 新则自动重新打包（仅后端未运行时） ----------
if "%READY%"=="0" (
  set "MAVEN_USER_HOME=%ROOT%\.cache\maven"
  set "TMP=%ROOT%\.cache\tmp"
  set "TEMP=%ROOT%\.cache\tmp"
  if not exist "%ROOT%\.cache\tmp" mkdir "%ROOT%\.cache\tmp"
  echo Checking source freshness >> "%LOG%"
  for /f %%s in ('powershell -NoProfile -Command "$j=Get-Item '%JAR%' -EA SilentlyContinue; $x=@(Get-ChildItem '%ROOT%\backend\src' -Recurse -File -EA SilentlyContinue); $x+=@(Get-Item '%ROOT%\backend\pom.xml' -EA SilentlyContinue); $n=$x[0]; foreach($f in $x){if($f.LastWriteTime -gt $n.LastWriteTime){$n=$f}}; if(-not $j -or ($n -and $n.LastWriteTime -gt $j.LastWriteTime)){'NEED_BUILD'}else{'UP_TO_DATE'}"') do set "BUILD=%%s"
  if "!BUILD!"=="NEED_BUILD" (
    echo Source newer than jar, packaging backend... >> "%LOG%"
    echo 检测到后端源码有更新，正在重新打包，请稍候…
    pushd "%ROOT%\backend"
    call mvnw.cmd -q -DskipTests package >> "%LOG%" 2>&1
    set "PKGERR=!ERRORLEVEL!"
    popd
    if not "!PKGERR!"=="0" (
      echo ERROR maven package failed: !PKGERR! >> "%LOG%"
      echo 后端重新打包失败，详情见 %LOG%
      pause
      exit /b 1
    )
    echo Package done >> "%LOG%"
  )
)

REM ---------- 2. 未运行则启动后端 ----------
if "%READY%"=="0" (
  if not exist "%JAR%" (
    echo ERROR jar not found >> "%LOG%"
    echo 后端 jar 未找到: %JAR%
    pause
    exit /b 1
  )
  echo Starting backend >> "%LOG%"
  start "YoutubeAI-Backend" /min cmd /c java -jar "%JAR%" --spring.web.resources.static-locations=file:%ROOT%/frontend/dist/,classpath:/static/ ^>^> "%APPDIR%backend.log" 2^>^&1
)

REM ---------- 3. 等待端口就绪（最多 90 秒） ----------
set /a TRIES=0
:WAITLOOP
if "%READY%"=="1" goto DONE
for /f %%r in ('powershell -NoProfile -Command "try{(New-Object Net.Sockets.TcpClient).Connect('%HOST%',%PORT%);'OK'}catch{'NO'}"') do set "PR=%%r"
if "%PR%"=="OK" (
  set "READY=1"
  echo Backend ready after !TRIES! tries >> "%LOG%"
  goto DONE
)
set /a TRIES+=1
if !TRIES! GEQ 90 (
  echo ERROR backend timeout >> "%LOG%"
  goto DONE
)
ping -n 2 127.0.0.1 >nul 2>&1
goto WAITLOOP

:DONE
REM ---------- 4. Edge App 模式打开独立窗口 ----------
if "%READY%"=="1" (
  echo Launching Edge app >> "%LOG%"
  start "" "%EDGE%" --app="%URL%" --user-data-dir="%USERDATA%" --window-size=1440,900 --window-position=80,60 --no-first-run --no-default-browser-check --disable-features=Translate
) else (
  echo Backend not ready, skip Edge >> "%LOG%"
)
endlocal
exit /b 0
