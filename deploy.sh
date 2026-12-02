#!/bin/bash
# KHY-Quant 服务器部署脚本
# 在服务器上执行：bash deploy.sh

set -e

echo "========================================"
echo "  KHY-Quant 部署脚本"
echo "========================================"

# ── 1. 安装 Docker ──
if ! command -v docker &> /dev/null; then
    echo "[1/5] 安装 Docker..."
    curl -fsSL https://get.docker.com | bash -s docker --mirror Aliyun
    systemctl enable docker
    systemctl start docker
    echo "  ✅ Docker 安装完成"
else
    echo "[1/5] Docker 已安装: $(docker --version)"
fi

# ── 2. 安装 Docker Compose ──
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null 2>&1; then
    echo "[2/5] 安装 Docker Compose..."
    curl -SL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64" \
        -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    echo "  ✅ Docker Compose 安装完成"
else
    echo "[2/5] Docker Compose 已安装"
fi

# ── 3. 拉取代码 ──
echo "[3/5] 拉取最新代码..."
if [ -d "/opt/khy-quant" ]; then
    cd /opt/khy-quant
    git pull origin main
else
    git clone https://gitee.com/procedure-haoyuan/khy-quant.git /opt/khy-quant
    cd /opt/khy-quant
fi
echo "  ✅ 代码已更新"

# ── 4. 配置环境变量 ──
echo "[4/5] 配置环境..."
if [ ! -f "/opt/khy-quant/backend/.env" ]; then
    cp /opt/khy-quant/backend/.env.example /opt/khy-quant/backend/.env
    # 生成随机 JWT secret
    JWT_SECRET=$(openssl rand -hex 32)
    sed -i "s/JWT_SECRET=.*/JWT_SECRET=${JWT_SECRET}/" /opt/khy-quant/backend/.env
    echo "  ✅ .env 已创建（请按需修改 /opt/khy-quant/backend/.env）"
else
    echo "  ✅ .env 已存在，跳过"
fi

# ── 5. 构建并启动 ──
echo "[5/5] 构建并启动容器..."
cd /opt/khy-quant
docker compose down --remove-orphans 2>/dev/null || docker-compose down --remove-orphans 2>/dev/null || true
docker compose build --no-cache 2>/dev/null || docker-compose build --no-cache
docker compose up -d 2>/dev/null || docker-compose up -d

echo ""
echo "========================================"
echo "  部署完成！"
echo "  前端访问: http://47.85.103.199"
echo "  后端API:  http://47.85.103.199:3000"
echo "  默认账号: admin / admin123"
echo "========================================"
echo ""
echo "查看日志: docker compose logs -f"
echo "停止服务: docker compose down"
