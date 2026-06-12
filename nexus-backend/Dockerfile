FROM node:16-alpine

LABEL maintainer="nexus-backend"
LABEL description="接口自动化测试平台后端服务"

WORKDIR /app

RUN apk add --no-cache \
    tzdata \
    && cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime \
    && echo "Asia/Shanghai" > /etc/timezone \
    && apk del tzdata

# 复制 package.json 和 package-lock.json
COPY package*.json ./

RUN npm install && \
    npm cache clean --force

# 复制所有文件（包括 ecosystem.config.js）
COPY . ./

# 检查文件是否存在
RUN ls -la
RUN ls -la signers/
RUN ls -la utils/
RUN ls -la services/
RUN ls -la controllers/
RUN ls -la routes/
RUN ls -la models/

RUN mkdir -p /app/logs && \
    chmod -R 755 /app/logs

EXPOSE 3000

ENV NODE_ENV=production \
    PORT=3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})" || exit 1

# 使用 index.js 直接启动，避免 PM2 配置文件问题
CMD ["node", "index.js"]
