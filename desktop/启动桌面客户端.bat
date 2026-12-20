@echo off
chcp 65001 >nul
title Youtube_AI 桌面客户端
cd /d "%~dp0"

echo ===================================================
echo            Youtube_AI 桌面客户端（开发模式）
echo ===================================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js 18+。
    pause
    exit
)

if not exist "node_modules\electron\dist\electron.exe" (
    echo [提示] 首次运行，正在安装依赖...
    call npm install --maxsockets 1
)

echo 正在启动桌面客户端...
echo （客户端会自动检测并拉起 8080 后端，请确保 MySQL / Redis / Ollama 已启动）
echo.
call npm start
pause
