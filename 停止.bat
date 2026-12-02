@echo off
chcp 65001 >nul
title KHY-Quant 停止服务

echo ========================================
echo   KHY-Quant 量化交易系统 停止中...
echo ========================================
echo.

echo [1/2] 关闭前端和后端进程...
taskkill /FI "WINDOWTITLE eq KHY-Quant 后端*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq KHY-Quant 前端*" /F >nul 2>&1

:: 关闭占用 3000 和 8080 端口的进程
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8080 " ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>&1

echo     [OK] 前端后端已停止

echo [2/2] 停止 PostgreSQL 服务...
powershell -Command "Start-Process powershell -Verb RunAs -ArgumentList '-Command','Stop-Service postgresql-x64-18' -Wait" >nul 2>&1
echo     [OK] PostgreSQL 已停止

echo.
echo 所有服务已停止。
pause
