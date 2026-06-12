# Docker 部署指南

## 快速开始

### 方式一：使用 Docker Compose（推荐）

Docker Compose 会自动启动后端服务。由于项目使用外部数据库，请确保数据库已配置并可访问。

#### 1. 配置环境变量

配置文件已与 `config/.env` 保持一致，包含以下真实配置：

- 应用数据库：10.15.145.218:3306
- 业务数据库：mysql-futures.test-bit.net:3306

如需修改，可以直接编辑 `docker-compose.yml` 中的环境变量，或挂载自定义配置文件。

或者创建 `.env` 文件在项目根目录：

```bash
# 服务器配置
PORT=3000
NODE_ENV=development

# 应用数据库配置
DB_HOST=10.15.145.218
DB_PORT=3306
DB_USER=bittap_apiauto
DB_PASSWORD=X0rJS4xGqWEftDQKlJouG87A
DB_NAME=bittap_apiauto

# 业务数据库配置
BUSINESS_DB_HOST=mysql-futures.test-bit.net
BUSINESS_DB_PORT=3306
BUSINESS_DB_USER=admin
BUSINESS_DB_PASSWORD=2MDu0nFuoPCz2ajxARe67fYT
BUSINESS_DB_NAME=futures_trade

# 日志配置
LOG_LEVEL=ERROR
LOG_CONSOLE=true
LOG_FILE=true
LOG_MAX_FILES=30

# 测试报告访问地址
REPORT_URL=http://bittap-apiauto.test-bit.net/test-reports
```

#### 2. 启动服务

```bash
# 构建并启动服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f nexus-backend

# 停止服务
docker-compose down
```

#### 3. 访问服务

后端 API 地址：http://bittap-apiauto.test-bit.net:3000

---

### 方式二：单独使用 Docker

#### 1. 构建镜像

```bash
docker build -t nexus-backend:latest .
```

#### 2. 运行容器

```bash
docker run -d \
  --name nexus-api \
  -p 3000:3000 \
  -e NODE_ENV=development \
  -e PORT=3000 \
  -e DB_HOST=10.15.145.218 \
  -e DB_PORT=3306 \
  -e DB_USER=bittap_apiauto \
  -e DB_PASSWORD=X0rJS4xGqWEftDQKlJouG87A \
  -e DB_NAME=bittap_apiauto \
  -e BUSINESS_DB_HOST=mysql-futures.test-bit.net \
  -e BUSINESS_DB_PORT=3306 \
  -e BUSINESS_DB_USER=admin \
  -e BUSINESS_DB_PASSWORD=2MDu0nFuoPCz2ajxARe67fYT \
  -e BUSINESS_DB_NAME=futures_trade \
  -e LOG_LEVEL=ERROR \
  -e REPORT_URL=http://bittap-apiauto.test-bit.net/test-reports \
  -v $(pwd)/logs:/app/logs \
  -v $(pwd)/config/.env:/app/config/.env:ro \
  -v $(pwd)/ecosystem.config.js:/app/ecosystem.config.js:ro \
  nexus-backend:latest
```

#### 3. 查看日志

```bash
docker logs -f nexus-api
```

---

## PM2 进程管理

后端服务使用 PM2 进行进程管理，提供以下功能：

### PM2 配置（ecosystem.config.js）

```javascript
module.exports = {
  apps: [{
    name: 'nexus-api',           // 应用名称
    script: './index.js',        // 启动脚本
    instances: 1,                // 实例数量
    autorestart: true,           // 自动重启
    watch: false,                // 不监听文件变化
    max_memory_restart: '1G',    // 内存限制
    max_restarts: 10,            // 最大重启次数
    min_uptime: '10s',           // 最小运行时间
  }]
}
```

### PM2 优势

1. **自动重启**：服务崩溃后自动重启
2. **内存管理**：超过 1GB 内存自动重启
3. **日志管理**：自动记录 stdout 和 stderr
4. **进程监控**：内置进程健康检查

### 查看 PM2 状态

```bash
# 进入容器
docker-compose exec nexus-backend sh

# 查看 PM2 状态
npx pm2 status

# 查看 PM2 日志
npx pm2 logs

# 查看 PM2 监控
npx pm2 monit
```

---

## 环境变量说明

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| NODE_ENV | 运行环境 | development |
| PORT | 服务端口 | 3000 |
| DB_HOST | 应用数据库主机 | 10.15.145.218 |
| DB_PORT | 应用数据库端口 | 3306 |
| DB_USER | 应用数据库用户 | bittap_apiauto |
| DB_PASSWORD | 应用数据库密码 | X0rJS4xGqWEftDQKlJouG87A |
| DB_NAME | 应用数据库名称 | bittap_apiauto |
| BUSINESS_DB_HOST | 业务数据库主机 | mysql-futures.test-bit.net |
| BUSINESS_DB_PORT | 业务数据库端口 | 3306 |
| BUSINESS_DB_USER | 业务数据库用户 | admin |
| BUSINESS_DB_PASSWORD | 业务数据库密码 | 2MDu0nFuoPCz2ajxARe67fYT |
| BUSINESS_DB_NAME | 业务数据库名称 | futures_trade |
| LOG_LEVEL | 日志级别 | ERROR |
| LOG_CONSOLE | 是否输出到控制台 | true |
| LOG_FILE | 是否输出到文件 | true |
| LOG_DIR | 日志目录 | /app/logs |
| LOG_MAX_FILES | 日志保留天数 | 30 |
| REPORT_URL | 测试报告访问地址 | http://bittap-apiauto.test-bit.net/test-reports |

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
docker-compose logs -f [service_name]

# 进入容器
docker-compose exec nexus-backend sh

# 重新构建镜像
docker-compose build --no-cache

# 停止并删除容器、网络、镜像
docker-compose down --rmi all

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
docker logs -f nexus-api

# 进入容器
docker exec -it nexus-api sh

# 停止容器
docker stop nexus-api

# 启动容器
docker start nexus-api

# 删除容器
docker rm nexus-api

# 删除镜像
docker rmi nexus-backend:latest

# 查看容器资源使用
docker stats nexus-api
```

### PM2 命令

```bash
# 进入容器
docker-compose exec nexus-backend sh

# 查看 PM2 状态
npx pm2 status

# 查看 PM2 日志
npx pm2 logs

# 查看 PM2 监控面板
npx pm2 monit

# 重启应用
npx pm2 restart nexus-api

# 停止应用
npx pm2 stop nexus-api

# 查看应用详情
npx pm2 describe nexus-api
```

---

## 生产环境部署建议

### 1. 使用外部数据库（当前配置）

项目已配置使用外部数据库：
- 应用数据库：10.15.145.218:3306 (bittap_apiauto)
- 业务数据库：mysql-futures.test-bit.net:3306 (futures_trade)

如需切换到其他数据库，修改 `docker-compose.yml` 中的环境变量：

```yaml
services:
  nexus-backend:
    environment:
      - DB_HOST=your-database-host
      - DB_PORT=3306
      - DB_USER=your-user
      - DB_PASSWORD=your-password
```

### 2. 数据持久化

```yaml
volumes:
  - ./logs:/app/logs
  - ./config/.env:/app/config/.env:ro
  - ./ecosystem.config.js:/app/ecosystem.config.js:ro
```

### 3. 资源限制

```yaml
services:
  nexus-backend:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
        reservations:
          cpus: '1'
          memory: 1G
```

### 4. 健康检查

Dockerfile 中已包含健康检查，也可以在 docker-compose.yml 中自定义：

```yaml
healthcheck:
  test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:3000/api/health"]
  interval: 30s
  timeout: 10s
  retries: 3
  start_period: 40s
```

### 5. 日志管理

```yaml
services:
  nexus-backend:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### 6. 网络隔离

```yaml
networks:
  nexus-network:
    driver: bridge
    ipam:
      config:
        - subnet: 172.20.0.0/16
```

### 7. PM2 配置优化

编辑 `ecosystem.config.js` 进行高级配置：

```javascript
module.exports = {
  apps: [{
    name: 'nexus-api',
    script: './index.js',
    instances: 'max',        // 使用所有 CPU 核心
    exec_mode: 'cluster',    // 集群模式
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    log_file: '/app/logs/pm2-combined.log',
    out_file: '/app/logs/pm2-out.log',
    error_file: '/app/logs/pm2-error.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    kill_timeout: 5000,
    listen_timeout: 10000,
    max_restarts: 10,
    min_uptime: '10s',
    // 高级配置
    node_args: '--max-old-space-size=2048',
    env_production: {
      NODE_ENV: 'production'
    }
  }]
}
```

---

## 故障排查

### 1. 容器无法启动

```bash
# 查看容器日志
docker-compose logs nexus-backend

# 查看容器退出原因
docker inspect nexus-api | grep -A 10 "State"

# 进入容器调试
docker-compose exec nexus-backend sh

# 查看 PM2 日志
npx pm2 logs
```

### 2. 数据库连接失败

```bash
# 检查 MySQL 连接
docker-compose exec nexus-backend sh -c "nc -zv 10.15.145.218 3306"

# 查看应用日志
docker-compose logs nexus-backend | grep -i error
```

### 3. PM2 进程频繁重启

```bash
# 进入容器查看 PM2 状态
docker-compose exec nexus-backend sh
npx pm2 status
npx pm2 logs

# 检查内存使用
npx pm2 monit
```

### 4. 端口冲突

```bash
# 查看端口占用
lsof -i:3000

# 修改 docker-compose.yml 中的端口映射
ports:
  - "3001:3000"
```

### 5. 权限问题

```bash
# 修改日志目录权限
chmod -R 755 logs

# 或在容器内修改
docker-compose exec nexus-backend chmod -R 755 /app/logs
```

---

## 与 Nginx 集成

### Nginx 配置示例

```nginx
upstream nexus_backend {
    server localhost:3000;
}

server {
    listen 80;
    server_name your-domain.com;

    location /api/ {
        proxy_pass http://nexus_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

---

## CI/CD 集成

### GitHub Actions 示例

```yaml
name: Build and Push Docker Image

on:
  push:
    branches: [ main ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Build Docker image
        run: docker build -t nexus-backend:${{ github.sha }} .
      
      - name: Push to Docker Hub
        run: |
          docker login -u ${{ secrets.DOCKER_USERNAME }} -p ${{ secrets.DOCKER_PASSWORD }}
          docker push nexus-backend:${{ github.sha }}
```

---

**文档版本**: v1.0.0  
**最后更新**: 2026-04-09
