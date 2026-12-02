@echo off
chcp 65001 >nul
echo ========================================
echo   KHY-Quant - node直接启动
echo ========================================
echo.
echo 正在启动后端服务...
cd backend
start "后端服务" cmd /k "node server.js"
timeout /t 3 /nobreak >nul
echo.
echo 正在启动前端服务...
cd ../frontend
start "前端服务" cmd /k "npm run dev"
echo.
echo 系统启动中，浏览器将自动打开
echo 访问地址: http://localhost:8080
echo.
pause
