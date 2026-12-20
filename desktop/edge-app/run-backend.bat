@echo off
setlocal EnableExtensions
set "APPDIR=%~dp0"
pushd "%APPDIR%..\.."
set "ROOT=%CD%"
popd
set "JAR=%ROOT%\backend\target\Youtube-0.0.1-SNAPSHOT.jar"
set "LOG=%APPDIR%backend.log"

echo ===== backend start %date% %time% ===== > "%LOG%"
echo JAR=%JAR% >> "%LOG%"
where java >nul 2>&1
if errorlevel 1 (
  echo Java not found in PATH >> "%LOG%"
  exit /b 1
)
java -jar "%JAR%" --spring.web.resources.static-locations=file:%ROOT%/frontend/dist/,classpath:/static/ >> "%LOG%" 2>&1
exit /b 0
