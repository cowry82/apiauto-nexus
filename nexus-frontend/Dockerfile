FROM node:16-alpine AS builder

WORKDIR /opt

RUN apk add --no-cache \
    git \
    curl \
    && corepack enable

# 复制所有文件（包括隐藏文件）
COPY . .

# 检查文件结构（详细）
RUN echo "=== 当前目录结构 ==="
RUN ls -la
RUN echo "=== 检查 index.html 文件 ==="
RUN cat index.html || echo "index.html 文件不存在"

# 检查 package.json
RUN echo "=== package.json 内容 ==="
RUN cat package.json

# 安装所有依赖（包括 devDependencies）
RUN echo "=== 开始安装依赖 ==="
RUN --mount=type=cache,id=npm-cache,target=/root/.npm \
    npm install

# 检查 node_modules
RUN echo "=== node_modules 目录 ==="
RUN ls -la node_modules/.bin | grep vite || echo "vite 命令不存在"
RUN ls -la node_modules/ | grep vite || echo "vite 包不存在"

# 执行构建
RUN echo "=== 开始构建 ==="
RUN npx vite build --outDir /opt/dist

# 检查构建产物
RUN echo "=== 构建产物 ==="
RUN ls -la /opt/dist || echo "dist 目录不存在"

# 复制 nginx.conf 到构建目录
RUN cp nginx.conf /opt/dist/

FROM nginx:alpine

WORKDIR /opt/dist

COPY --from=builder /opt/dist /opt/dist

# 从构建阶段复制 nginx.conf
COPY --from=builder /opt/dist/nginx.conf /etc/nginx/conf.d/default.conf

RUN mkdir -p /opt/dist/assets \
    && chown -R nginx:nginx /opt/dist \
    && chown -R nginx:nginx /var/cache/nginx \
    && chown -R nginx:nginx /var/log/nginx \
    && touch /var/run/nginx.pid \
    && chown -R nginx:nginx /var/run/nginx.pid

EXPOSE 80

USER nginx

ENTRYPOINT ["nginx", "-g", "daemon off;"]
