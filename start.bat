@echo off
chcp 65001 >nul
echo ================================================
echo   KHY-Quant 量化交易系统 - Docker 一键启动
echo ================================================

:: 检查 Docker
docker --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Docker，请先安装 Docker Desktop
    pause
    exit /b 1
)

:: 如果没有 .env 文件，从模板复制
if not exist ".env" (
    echo [提示] 未找到 .env 文件，使用默认配置...
    copy .env.example .env >nul
)

echo [1/3] 构建镜像（首次运行需要几分钟）...
docker compose build
if errorlevel 1 (
    echo [错误] 镜像构建失败，请检查 Docker 是否正常运行
    pause
    exit /b 1
)

echo [2/3] 启动服务...
docker compose up -d
if errorlevel 1 (
    echo [错误] 服务启动失败
    pause
    exit /b 1
)

echo [3/3] 等待服务就绪...
timeout /t 5 /nobreak >nul

docker compose ps

echo.
echo ================================================
echo   启动完成！
echo   前端访问地址: http://localhost:8080
echo   后端API地址:  http://localhost:3000
echo   默认账号: admin / admin123
echo ================================================
echo.
echo 查看日志: docker compose logs -f
echo 停止服务: docker compose down
echo.
pause
