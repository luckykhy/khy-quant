#!/bin/bash
# KHY-Quant 一键启动脚本 (Linux/macOS)

set -e

echo "================================================"
echo "  KHY-Quant 量化交易系统 - Docker 一键启动"
echo "================================================"

# 检查 Docker 是否安装
if ! command -v docker &> /dev/null; then
    echo "[错误] 未检测到 Docker，请先安装 Docker Desktop 或 Docker Engine"
    exit 1
fi

# 检查 docker compose 命令
if docker compose version &> /dev/null 2>&1; then
    COMPOSE_CMD="docker compose"
elif command -v docker-compose &> /dev/null; then
    COMPOSE_CMD="docker-compose"
else
    echo "[错误] 未检测到 docker compose，请升级 Docker 到最新版本"
    exit 1
fi

# 如果没有 .env 文件，从模板复制
if [ ! -f ".env" ]; then
    echo "[提示] 未找到 .env 文件，使用默认配置..."
    cp .env.example .env
fi

echo "[1/3] 构建镜像（首次运行需要几分钟）..."
$COMPOSE_CMD build

echo "[2/3] 启动服务..."
$COMPOSE_CMD up -d

echo "[3/3] 等待服务就绪..."
sleep 5

# 检查服务状态
$COMPOSE_CMD ps

echo ""
echo "================================================"
echo "  启动完成！"
echo "  前端访问地址: http://localhost:8080"
echo "  后端API地址:  http://localhost:3000"
echo "  默认账号: admin / admin123"
echo "================================================"
echo ""
echo "查看日志: docker compose logs -f"
echo "停止服务: docker compose down"
