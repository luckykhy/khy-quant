@echo off
chcp 65001 >nul
title KHY-Quant 量化交易系统

set NODE=%~dp0tools\node-portable\node.exe
set BACKEND=%~dp0backend
set FRONTEND=%~dp0frontend

echo ========================================
echo   KHY-Quant 量化交易系统 启动中...
echo ========================================
echo.

:: 启动 PostgreSQL 服务（需要管理员权限）
echo [1/3] 启动 PostgreSQL 数据库...
sc query postgresql-x64-18 | findstr "RUNNING" >nul 2>&1
if %errorlevel% neq 0 (
    powershell -Command "Start-Process powershell -Verb RunAs -ArgumentList '-Command','Start-Service postgresql-x64-18' -Wait" >nul 2>&1
    timeout /t 3 /nobreak >nul
    sc query postgresql-x64-18 | findstr "RUNNING" >nul 2>&1
    if %errorlevel% eq 0 (
        echo     [OK] PostgreSQL 已启动
    ) else (
        echo     [警告] PostgreSQL 启动失败，请手动检查
    )
) else (
    echo     [OK] PostgreSQL 已在运行
)

:: 启动后端
echo [2/3] 启动后端服务 (端口 3000)...
start "KHY-Quant 后端" /min cmd /c ""%NODE%" "%BACKEND%\server.js" 2>&1"
timeout /t 2 /nobreak >nul
echo     [OK] 后端已启动

:: 启动前端
echo [3/3] 启动前端服务 (端口 8080)...
start "KHY-Quant 前端" /min cmd /c "cd /d "%FRONTEND%" && "%NODE%" node_modules/vite/bin/vite.js --host 0.0.0.0 --port 8080 2>&1"
timeout /t 3 /nobreak >nul
echo     [OK] 前端已启动

echo.
echo ========================================
echo   启动完成！
echo   前端地址: http://localhost:8080
echo   后端地址: http://localhost:3000
echo   管理员账号: admin@quant.com
echo   管理员密码: admin123
echo ========================================
echo.

:: 等待后自动打开浏览器
timeout /t 2 /nobreak >nul
start http://localhost:8080

echo 按任意键退出此窗口（服务继续在后台运行）...
pause >nul
