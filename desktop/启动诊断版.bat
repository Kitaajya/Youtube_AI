@echo off
chcp 65001 >nul
title Youtube_AI 桌面客户端 - 诊断启动
echo ============================================
echo   Youtube_AI 桌面客户端 诊断启动
echo ============================================
echo.

set "EXE=%~dp0dist-v2\win-unpacked\Youtube_AI.exe"
if not exist "%EXE%" set "EXE=%~dp0release\Youtube_AI_桌面版.exe"

echo 启动程序: %EXE%
echo.
echo 正在启动（禁用GPU加速模式，解决黑屏/闪退/无窗口问题）...
echo 如果程序正常，会先出现一个深色启动页，然后打开主窗口。
echo 这个窗口会保持打开以显示错误信息，请勿关闭。
echo.

"%EXE%" --disable-gpu --disable-software-rasterizer --enable-logging --v=1
echo.
echo ============================================
echo 程序已退出，退出码: %errorlevel%
echo 如果上方有错误信息，请截图反馈。
echo ============================================
pause
