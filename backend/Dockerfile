FROM node:18-alpine

WORKDIR /app

# 安装Python和依赖（用于Python脚本）
RUN apk add --no-cache python3 py3-pip && \
    pip3 install pandas akshare --break-system-packages

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 3000

CMD ["node", "server.js"]
