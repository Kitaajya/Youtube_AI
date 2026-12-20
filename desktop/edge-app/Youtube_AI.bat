@echo off
setlocal EnableExtensions
title Youtube_AI Launcher
mode con: cols=76 lines=24
cls
echo.
echo  ============================================================
echo    Youtube_AI Desktop Client - Launcher
echo  ============================================================
echo.

set "APPDIR=%~dp0"
pushd "%APPDIR%..\.."
set "ROOT=%CD%"
popd

set "JAR=%ROOT%\backend\target\Youtube-0.0.1-SNAPSHOT.jar"
set "RUNBAT=%APPDIR%run-backend.bat"
set "URL=http://127.0.0.1:8080/index.html"
set "USERDATA=%APPDIR%_browserdata"
set "LOG=%APPDIR%launch.log"

echo  [1/3] Locating Microsoft Edge ...
set "EDGE=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=C:\Program Files\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" (
  echo  [ERROR] Microsoft Edge not found.
  pause
  exit /b 1
)
echo        Found.

echo.
echo  [2/3] Checking backend on port 8080 ...
netstat -ano | findstr ":8080" | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 goto BACKEND_OK
if not exist "%JAR%" (
  echo  [ERROR] Backend jar not found: %JAR%
  pause
  exit /b 1
)
echo        Not running. Starting backend in background ...
start "YoutubeAI-Backend" /min "%RUNBAT%"
echo        Waiting 15 seconds for backend to boot ...
ping -n 16 127.0.0.1 >nul 2>&1
netstat -ano | findstr ":8080" | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
  echo  [ERROR] Backend did not start. See: %APPDIR%backend.log
  if exist "%APPDIR%backend.log" type "%APPDIR%backend.log"
  pause
  exit /b 1
)
:BACKEND_OK
echo        Backend is ready.

echo  ===== %date% %time% ===== > "%LOG%"
echo  ROOT=%ROOT% >> "%LOG%"
echo  JAR=%JAR% >> "%LOG%"
echo  EDGE=%EDGE% >> "%LOG%"
echo  Backend ready >> "%LOG%"

echo.
echo  [3/3] Opening the app window ...
start "" "%EDGE%" --app="%URL%" --user-data-dir="%USERDATA%" --window-size=1440,900 --window-position=80,60 --no-first-run --no-default-browser-check --disable-features=Translate
echo  Edge app launched >> "%LOG%"
echo.
echo  Done. The app window should appear shortly.
echo  This console closes in 5 seconds. Backend keeps running.
echo.
ping -n 6 127.0.0.1 >nul 2>&1
exit /b 0
