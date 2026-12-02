@echo off
chcp 65001 >nul
title KHY-Quant 量化交易系统

set ROOT=%~dp0
set NODE=%ROOT%tools\node-portable\node.exe

:: 将便携版 node 加入当前会话的 PATH，使 node 命令可直接使用
set PATH=%ROOT%tools\node-portable;%PATH%

echo ========================================
echo   KHY-Quant 量化交易系统 启动中...
echo ========================================
echo.

:: 启动 PostgreSQL
echo [1/3] 检查 PostgreSQL 数据库...
sc query postgresql-x64-18 | findstr "RUNNING" >nul 2>&1
if %errorlevel% neq 0 (
    echo     正在启动 PostgreSQL，需要管理员权限...
    powershell -Command "Start-Process powershell -Verb RunAs -ArgumentList '-Command','Start-Service postgresql-x64-18' -Wait"
    timeout /t 3 /nobreak >nul
) else (
    echo     [OK] PostgreSQL 已在运行
)

:: 启动后端
echo [2/3] 启动后端服务 (端口 3000)...
start "KHY后端" cmd /k ""%NODE%" "%ROOT%backend\server.js""
timeout /t 4 /nobreak >nul
echo     [OK] 后端已启动

:: 启动前端
echo [3/3] 启动前端服务 (端口 8080)...
start "KHY前端" cmd /k "cd /d "%ROOT%frontend" && "%NODE%" node_modules\vite\bin\vite.js --host 0.0.0.0 --port 8080"
timeout /t 4 /nobreak >nul
echo     [OK] 前端已启动

echo.
echo ========================================
echo   启动完成！
echo   访问地址: http://localhost:8080
echo   账号: admin@quant.com  密码: admin123
echo ========================================
echo.
timeout /t 2 /nobreak >nul
start http://localhost:8080
pause
