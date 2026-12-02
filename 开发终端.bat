@echo off
chcp 65001 >nul
title KHY-Quant 开发终端

set ROOT=%~dp0

:: 注入便携版 node 到 PATH
set PATH=%ROOT%tools\node-portable;%PATH%

echo ========================================
echo   KHY-Quant 开发终端
echo   node / npm / npx 已可直接使用
echo ========================================
echo.
echo 常用命令：
echo   node backend/scripts/test-kline-api.js
echo   node backend/scripts/check-db-connection.js
echo   python backend/scripts/test-akshare.py
echo.

:: 验证
node -e "console.log('node ' + process.version + ' 就绪')"

echo.
cmd /k
