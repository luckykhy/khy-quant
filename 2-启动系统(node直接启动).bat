@echo off
chcp 65001 >nul
title KHY-Quant

set ROOT=%~dp0

echo ========================================
echo   KHY-Quant - node direct start
echo ========================================
echo.

:: Detect Node.js
set NODE=
if exist "%ROOT%tools\node-portable\node.exe" (
    set NODE=%ROOT%tools\node-portable\node.exe
    set PATH=%ROOT%tools\node-portable;%PATH%
    echo [Node] portable: %ROOT%tools\node-portable\node.exe
) else (
    where node >nul 2>&1
    if %errorlevel%==0 (
        for /f "delims=" %%i in ('where node') do (
            if not defined NODE set NODE=%%i
        )
        echo [Node] system: %NODE%
    ) else (
        echo [ERROR] Node.js not found. Please install from https://nodejs.org
        pause
        exit /b 1
    )
)

:: Start backend
echo.
echo [1/2] Starting backend (port 3000)...
start "KHY-Backend" cmd /k "set PORT=3000&& set DB_TYPE=sqlite&& "%NODE%" "%ROOT%backend\server.js""
timeout /t 5 /nobreak >nul
echo     [OK] Backend started

:: Start frontend preview (requires npm run build first)
echo [2/2] Starting frontend preview (port 8080)...
start "KHY-Frontend" cmd /k "cd /d "%ROOT%frontend" && "%NODE%" node_modules\vite\bin\vite.js preview --host 0.0.0.0 --port 8080"
timeout /t 5 /nobreak >nul
echo     [OK] Frontend started

echo.
echo ========================================
echo   Ready!  http://localhost:8080
echo   Login:  admin / admin123
echo   Note: frontend requires npm run build
echo ========================================
echo.
timeout /t 3 /nobreak >nul
start http://localhost:8080
pause
