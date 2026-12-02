FROM node:20-slim

WORKDIR /app

# Use Aliyun mirrors for faster downloads in China
RUN sed -i 's|deb.debian.org|mirrors.aliyun.com|g' /etc/apt/sources.list.d/debian.sources 2>/dev/null; \
    sed -i 's|deb.debian.org|mirrors.aliyun.com|g' /etc/apt/sources.list 2>/dev/null; \
    true

# Install Python (for akshare), curl (for healthcheck), and build tools (for native modules)
RUN apt-get update && \
    apt-get install -y --no-install-recommends python3 python3-pip curl build-essential && \
    rm -rf /var/lib/apt/lists/*

# Install Python packages using Aliyun PyPI mirror
RUN pip3 install akshare pandas numpy \
    -i https://mirrors.aliyun.com/pypi/simple/ \
    --trusted-host mirrors.aliyun.com \
    --break-system-packages \
    --timeout 300

# Use Aliyun npm mirror
RUN npm config set registry https://registry.npmmirror.com

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

EXPOSE 3000

CMD ["sh", "-c", "node scripts/seed.js && node server.js"]
