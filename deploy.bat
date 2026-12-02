@echo off
chcp 65001 >nul 2>&1
setlocal enabledelayedexpansion

echo.
echo ╔═══════════════════════════════════════════════════╗
echo ║       KHY-Quant 量化交易系统 - Windows 一键部署    ║
echo ╚═══════════════════════════════════════════════════╝
echo.

:: ---------- 1. Check Docker ----------
where docker >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARN] 未检测到 Docker，正在尝试通过 winget 安装 Docker Desktop...
    echo.
    where winget >nul 2>&1
    if %errorlevel% neq 0 (
        echo [ERROR] 未找到 winget，请手动安装 Docker Desktop:
        echo         https://www.docker.com/products/docker-desktop/
        echo.
        echo 安装完成后重新运行此脚本。
        pause
        exit /b 1
    )
    winget install -e --id Docker.DockerDesktop --accept-source-agreements --accept-package-agreements
    if %errorlevel% neq 0 (
        echo [ERROR] Docker Desktop 安装失败，请手动下载安装:
        echo         https://www.docker.com/products/docker-desktop/
        pause
        exit /b 1
    )
    echo.
    echo [INFO] Docker Desktop 已安装，请完成以下步骤：
    echo        1. 从开始菜单启动 Docker Desktop
    echo        2. 等待 Docker 引擎启动完成（托盘图标变绿）
    echo        3. 重新运行此脚本
    echo.
    pause
    exit /b 0
)

echo [INFO] Docker 已安装

:: ---------- 2. Check Docker daemon ----------
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARN] Docker 引擎未运行，正在尝试启动 Docker Desktop...
    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe" 2>nul
    echo [INFO] 等待 Docker 引擎启动（最多 60 秒）...
    set /a waited=0
    :wait_docker
    if !waited! geq 60 (
        echo [ERROR] Docker 引擎启动超时，请手动启动 Docker Desktop 后重试
        pause
        exit /b 1
    )
    timeout /t 3 /nobreak >nul
    set /a waited+=3
    docker info >nul 2>&1
    if %errorlevel% neq 0 goto wait_docker
    echo [INFO] Docker 引擎已就绪
)

:: ---------- 3. Check Docker Compose ----------
docker compose version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker Compose 不可用，请确保 Docker Desktop 版本 ^>= 4.x
    pause
    exit /b 1
)
echo [INFO] Docker Compose 已就绪

:: ---------- 4. Build & Start ----------
echo.
echo [INFO] 开始构建并启动所有服务（首次约需 5-10 分钟）...
echo.

docker compose up -d --build
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] 服务启动失败，请检查上方错误信息
    pause
    exit /b 1
)

:: ---------- 5. Wait for health ----------
echo.
echo [INFO] 等待服务就绪...
set /a waited=0
:wait_health
if !waited! geq 120 (
    echo [WARN] 健康检查超时，服务可能仍在启动中
    goto summary
)
timeout /t 3 /nobreak >nul
set /a waited+=3
curl -sf http://localhost:3000/health >nul 2>&1
if %errorlevel% neq 0 goto wait_health
echo [INFO] 后端服务已就绪

:: ---------- 6. Summary ----------
:summary
echo.
echo ╔═══════════════════════════════════════════════════╗
echo ║              部署完成！访问方式如下：               ║
echo ╠═══════════════════════════════════════════════════╣
echo ║                                                   ║
echo ║  前端界面：http://localhost:8080                   ║
echo ║  后端API ：http://localhost:3000                   ║
echo ║                                                   ║
echo ╠═══════════════════════════════════════════════════╣
echo ║  常用命令（在此目录下执行）：                        ║
echo ║  查看日志：docker compose logs -f                  ║
echo ║  停止服务：docker compose down                     ║
echo ║  重启服务：docker compose restart                  ║
echo ╚═══════════════════════════════════════════════════╝
echo.

:: Open browser
start http://localhost:8080

pause
