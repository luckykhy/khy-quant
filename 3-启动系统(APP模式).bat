@echo off
chcp 65001 >nul
echo ========================================
echo   KHY-Quant - APP模式启动
echo ========================================
echo.
echo 正在启动桌面应用...
cd app
start "" "KHY-Quant量化交易系统.exe"
echo.
echo APP已启动，请稍候...
echo.
pause
