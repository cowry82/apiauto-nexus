# Docker 部署指南

## 快速开始

### 方式一：使用 Docker Compose（推荐）

#### 1. 配置环境变量

编辑 `.env.production` 文件，配置 API 地址：

```bash
# 生产环境配置
VITE_API_BASE_URL=http://bittap-apiauto.test-bit.net:3000
VITE_APP_TITLE=接口自动化测试平台
VITE_APP_VERSION=1.0.0
```

#### 2. 启动服务

```bash
# 构建并启动服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f nexus-frontend

# 停止服务
docker-compose down
```

#### 3. 访问服务

前端访问地址：http://localhost

---

### 方式二：单独使用 Docker

#### 1. 构建镜像

```bash
docker build -t nexus-frontend:latest .
```

#### 2. 运行容器

```bash
docker run -d \
  --name nexus-frontend \
  -p 80:80 \
  nexus-frontend:latest
```

#### 3. 查看日志

```bash
docker logs -f nexus-frontend
```

---

## 多阶段构建说明

Dockerfile 使用多阶段构建，参考生产环境配置：

### 阶段一：构建阶段（builder）
- 基于 `node:16-alpine` 镜像
- **使用 corepack**：启用包管理功能
- **缓存优化**：使用 Docker 缓存挂载提高构建速度
- **安装生产依赖**：`npm install --production`
- 生成静态文件到 `/opt/dist` 目录

### 阶段二：运行阶段
- 基于 `nginx:alpine` 镜像
- **工作目录**：`/opt/dist`
- **安全优化**：使用非 root 用户（nginx）运行
- **权限管理**：正确设置文件和目录权限
- **健康检查**：自动监控服务状态
- **日志管理**：限制日志文件大小
- 配置 Nginx 提供静态文件服务
- 配置反向代理到后端 API

### 配置亮点

1. **生产环境结构**
   - 工作目录：`/opt/`（构建阶段）和 `/opt/dist`（运行阶段）
   - 使用 `corepack enable` 启用包管理
   - 与生产环境 Dockerfile 结构保持一致

2. **缓存优化**
   ```dockerfile
   RUN --mount=type=cache,id=npm-cache,target=/root/.npm \
       npm install --production
   ```
   提高构建速度，节省网络带宽

3. **安全性**
   ```dockerfile
   USER nginx
   ```
   使用非 root 用户运行，符合生产环境安全标准

4. **Nginx 配置**
   - 根目录：`/opt/dist`
   - API 代理：`bittap-apiauto.test-bit.net:3000`
   - 静态资源缓存：30 天

---

## Nginx 配置说明

### 主要配置

```nginx
# Vue Router history 模式支持
location / {
    try_files $uri $uri/ /index.html;
}

# API 反向代理
location /api/ {
    proxy_pass http://bittap-apiauto.test-bit.net:3000;
}

# 静态资源缓存
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
    expires 30d;
    add_header Cache-Control "public, immutable";
}
```

### 自定义 Nginx 配置

如需修改 Nginx 配置：

1. 编辑 `nginx.conf` 文件
2. 重新构建镜像：`docker-compose build`
3. 重启服务：`docker-compose up -d`

---

## 环境变量说明

### 构建时环境变量（ARG）

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| VITE_API_BASE_URL | 后端 API 地址 | http://bittap-apiauto.test-bit.net:3000 |
| VITE_APP_TITLE | 应用标题 | 接口自动化测试平台 |
| VITE_APP_VERSION | 应用版本 | 1.0.0 |

### 使用方式

**方式一：通过 docker-compose.yml（推荐）**

```yaml
services:
  nexus-frontend:
    build:
      args:
        VITE_API_BASE_URL: http://your-api-server:3000
        VITE_APP_TITLE: 自定义标题
        VITE_APP_VERSION: 2.0.0
```

**方式二：通过 docker build 命令**

```bash
docker build \
  --build-arg VITE_API_BASE_URL=http://your-api-server:3000 \
  -t nexus-frontend:latest .
```

**方式三：使用 .env 文件**

创建 `.env` 文件：
```bash
VITE_API_BASE_URL=http://your-api-server:3000
VITE_APP_TITLE=自定义标题
VITE_APP_VERSION=2.0.0
```

然后在 docker-compose.yml 中引用：
```yaml
services:
  nexus-frontend:
    build:
      args:
        VITE_API_BASE_URL: ${VITE_API_BASE_URL}
        VITE_APP_TITLE: ${VITE_APP_TITLE}
        VITE_APP_VERSION: ${VITE_APP_VERSION}
```

---

## 常用命令

### Docker Compose 命令

```bash
# 启动服务
docker-compose up -d

# 停止服务
docker-compose stop

# 重启服务
docker-compose restart

# 查看日志
docker-compose logs -f nexus-frontend

# 进入容器
docker-compose exec nexus-frontend sh

# 重新构建镜像
docker-compose build --no-cache

# 停止并删除容器
docker-compose down

# 查看服务状态
docker-compose ps
```

### Docker 命令

```bash
# 查看运行中的容器
docker ps

# 查看所有容器
docker ps -a

# 查看容器日志
docker logs -f nexus-frontend

# 进入容器
docker exec -it nexus-frontend sh

# 停止容器
docker stop nexus-frontend

# 启动容器
docker start nexus-frontend

# 删除容器
docker rm nexus-frontend

# 删除镜像
docker rmi nexus-frontend:latest
```

---

## 生产环境部署建议

### 1. 使用 HTTPS

创建 SSL 证书配置：

```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    
    # ... 其他配置
}

# HTTP 重定向到 HTTPS
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}
```

修改 `docker-compose.yml`：

```yaml
services:
  nexus-frontend:
    # ... 其他配置
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./ssl:/etc/nginx/ssl:ro
```

### 2. 配置资源限制

```yaml
services:
  nexus-frontend:
    # ... 其他配置
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 512M
        reservations:
          cpus: '0.5'
          memory: 256M
```

### 3. 日志管理

```yaml
services:
  nexus-frontend:
    # ... 其他配置
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### 4. 健康检查

已配置健康检查端点 `/health`，可通过以下方式验证：

```bash
# 容器内健康检查
curl http://localhost/health

# 外部访问
curl http://your-domain.com/health
```

---

## 与后端集成部署

### 使用 Docker Compose 统一部署

创建项目根目录的 `docker-compose.yml`：

```yaml
version: '3.8'

services:
  nexus-frontend:
    build:
      context: ./nexus-frontend
      dockerfile: Dockerfile
    container_name: nexus-frontend
    restart: unless-stopped
    ports:
      - "80:80"
    networks:
      - nexus-network
    depends_on:
      - nexus-backend

  nexus-backend:
    build:
      context: ./nexus-backend
      dockerfile: Dockerfile
    container_name: nexus-api
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - PORT=3000
      - DB_HOST=10.15.145.218
      - DB_PORT=3306
      - DB_USER=bittap_apiauto
      - DB_PASSWORD=X0rJS4xGqWEftDQKlJouG87A
      - DB_NAME=bittap_apiauto
      - BUSINESS_DB_HOST=mysql-futures.test-bit.net
      - BUSINESS_DB_PORT=3306
      - BUSINESS_DB_USER=admin
      - BUSINESS_DB_PASSWORD=2MDu0nFuoPCz2ajxARe67fYT
      - BUSINESS_DB_NAME=futures_trade
      - LOG_LEVEL=ERROR
      - LOG_CONSOLE=true
      - LOG_FILE=true
      - LOG_DIR=/app/logs
      - LOG_MAX_FILES=30
      - REPORT_URL=http://bittap-apiauto.test-bit.net/test-reports
    volumes:
      - ./nexus-backend/logs:/app/logs
      - ./nexus-backend/config/.env:/app/config/.env:ro
    networks:
      - nexus-network

networks:
  nexus-network:
    driver: bridge
```

启动所有服务：

```bash
docker-compose up -d
```

---

## 故障排查

### 1. 页面无法访问

```bash
# 检查容器状态
docker-compose ps

# 查看容器日志
docker-compose logs nexus-frontend

# 检查 Nginx 配置
docker-compose exec nexus-frontend nginx -t

# 检查端口占用
lsof -i:80
```

### 2. API 请求失败

```bash
# 检查后端服务状态
docker-compose ps nexus-backend

# 测试 API 连接
curl http://bittap-apiauto.test-bit.net:3000/api/health

# 查看 Nginx 错误日志
docker-compose exec nexus-frontend cat /var/log/nginx/nexus-error.log
```

### 3. 静态资源 404

```bash
# 检查构建产物
docker-compose exec nexus-frontend ls -la /usr/share/nginx/html

# 重新构建
docker-compose build --no-cache
docker-compose up -d
```

### 4. 权限问题

```bash
# 进入容器
docker-compose exec nexus-frontend sh

# 检查文件权限
ls -la /usr/share/nginx/html

# 修复权限
chmod -R 755 /usr/share/nginx/html
```

---

## 构建优化

### 1. 使用构建缓存

Docker 会缓存每一层，修改代码后只会重新构建变化的层。

### 2. 优化依赖安装

```dockerfile
# 先复制 package.json，利用缓存
COPY package*.json ./
RUN npm install

# 再复制源代码
COPY . .
```

### 3. 多阶段构建减小镜像体积

- 构建阶段：约 200MB（包含 Node.js 和依赖）
- 运行阶段：约 25MB（仅 Nginx 和静态文件）

---

## CI/CD 集成

### GitHub Actions 示例

```yaml
name: Build and Push Frontend Docker Image

on:
  push:
    branches: [ main ]
    paths:
      - 'nexus-frontend/**'

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Build Docker image
        run: |
          cd nexus-frontend
          docker build -t nexus-frontend:${{ github.sha }} .
      
      - name: Push to Docker Hub
        run: |
          docker login -u ${{ secrets.DOCKER_USERNAME }} -p ${{ secrets.DOCKER_PASSWORD }}
          docker push nexus-frontend:${{ github.sha }}
```

---

## 性能优化

### 1. Gzip 压缩

已在 `nginx.conf` 中配置 Gzip 压缩，压缩率约 70%。

### 2. 静态资源缓存

静态资源（JS、CSS、图片等）缓存 30 天。

### 3. HTTP/2 支持

使用 HTTPS 时自动启用 HTTP/2。

### 4. CDN 加速

建议将静态资源部署到 CDN，修改构建配置：

```javascript
// vite.config.js
export default defineConfig({
  base: 'https://cdn.your-domain.com/',
  // ... 其他配置
})
```

---

**文档版本**: v1.0.0  
**最后更新**: 2026-04-09
