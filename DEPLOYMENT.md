# 接口自动化测试平台部署文档

## 目录
- [环境要求](#环境要求)
- [部署架构](#部署架构)
- [数据库配置](#数据库配置)
- [后端部署](#后端部署)
- [前端部署](#前端部署)
- [Nginx配置](#nginx配置)
- [服务管理](#服务管理)
- [常见问题](#常见问题)

---

## 环境要求

### 服务器要求
- **操作系统**: Linux (推荐 Ubuntu 20.04+ 或 CentOS 7+)
- **内存**: 最低 2GB，推荐 4GB+
- **磁盘空间**: 最低 10GB

### 软件环境
- **Node.js**: v16.x 或更高版本
- **npm**: v8.x 或更高版本
- **MySQL**: 5.7+ 或 8.0+
- **Nginx**: 1.18+
- **PM2**: 全局安装

### 安装 Node.js 和 npm
```bash
# 使用 nvm 安装 Node.js (推荐)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 16
nvm use 16

# 或使用包管理器安装 (Ubuntu/Debian)
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证安装
node -v
npm -v
```

### 安装 PM2
```bash
# 全局安装 PM2
npm install -g pm2

# 验证安装
pm2 -v
```

### 安装 Nginx
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install nginx

# CentOS/RHEL
sudo yum install epel-release
sudo yum install nginx

# 启动 Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# 验证安装
nginx -v
```

---

## 部署架构

```
┌─────────────────────────────────────────────────────────┐
│                      Nginx (80/443)                      │
│  - 静态文件服务 (Vue前端)                                │
│  - 反向代理 /api/* -> Node.js后端                        │
└─────────────────────────────────────────────────────────┘
                          │
                          ├─────────────────┐
                          │                 │
                          ▼                 ▼
              ┌──────────────────┐  ┌─────────────────┐
              │  Vue前端(静态)    │  │ Node.js后端      │
              │  /var/www/nexus  │  │ PM2管理          │
              │                  │  │ 端口: 3000       │
              └──────────────────┘  └─────────────────┘
                                            │
                                            ▼
                                    ┌─────────────────┐
                                    │    MySQL        │
                                    │  端口: 3306     │
                                    └─────────────────┘
```

---

## 数据库配置

### 1. 创建数据库
```bash
# 登录 MySQL
mysql -u root -p

# 创建数据库
CREATE DATABASE bittap_apiauto DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 创建用户并授权
CREATE USER 'nexus'@'localhost' IDENTIFIED BY 'your_strong_password';
GRANT ALL PRIVILEGES ON bittap_apiauto.* TO 'nexus'@'localhost';
FLUSH PRIVILEGES;

# 退出 MySQL
EXIT;
```

### 2. 初始化数据库表结构
```bash
# 进入后端目录
cd nexus-backend

# 方式1: 使用初始化脚本
mysql -u nexus -p bittap_apiauto < init.sql

# 方式2: 使用 Node.js 脚本初始化
npm run init-db
```

---

## 后端部署

### 1. 上传代码
```bash
# 创建项目目录
sudo mkdir -p /opt/nexus
sudo chown -R $USER:$USER /opt/nexus

# 上传代码到服务器 (在本地执行)
scp -r nexus-backend user@server:/opt/nexus/

# 或使用 Git 克隆
cd /opt/nexus
git clone <repository-url> .
```

### 2. 安装依赖
```bash
cd /opt/nexus/nexus-backend
npm install --production
```

### 3. 配置环境变量
```bash
# 复制环境变量模板
cp .env.example .env

# 编辑配置文件
vim .env
```

修改以下关键配置：
```bash
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=nexus
DB_PASSWORD=your_strong_password
DB_NAME=bittap_apiauto

# 业务数据库配置（用于断言验证）
BIZ_DB_HOST=localhost
BIZ_DB_PORT=3306
BIZ_DB_USER=your_biz_user
BIZ_DB_PASSWORD=your_biz_password
BIZ_DB_NAME=futures_trade

# 服务器配置
PORT=3000
NODE_ENV=production

# API 基础 URL
BASE_URL=https://openapi.test-bit.net

# 日志配置
LOG_LEVEL=INFO
LOG_CONSOLE=false
LOG_FILE=true
LOG_DIR=/var/log/nexus
LOG_MAX_FILES=30

# 安全配置
JWT_SECRET=your_random_jwt_secret_key_here
SESSION_SECRET=your_random_session_secret_key_here
```

### 4. 创建日志目录
```bash
sudo mkdir -p /var/log/nexus
sudo chown -R $USER:$USER /var/log/nexus
```

### 5. 使用 PM2 启动服务

#### 方式1: 使用 npm 脚本
```bash
cd /opt/nexus/nexus-backend
npm run pm2-start
```

#### 方式2: 使用 PM2 命令
```bash
cd /opt/nexus/nexus-backend
pm2 start index.js --name nexus-api
```

#### 方式3: 使用 PM2 配置文件（推荐）

创建 `ecosystem.config.js` 文件：
```javascript
module.exports = {
  apps: [{
    name: 'nexus-api',
    script: './index.js',
    cwd: '/opt/nexus/nexus-backend',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/var/log/nexus/pm2-error.log',
    out_file: '/var/log/nexus/pm2-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
  }]
}
```

启动服务：
```bash
pm2 start ecosystem.config.js
```

### 6. 设置 PM2 开机自启
```bash
# 保存当前 PM2 进程列表
pm2 save

# 生成开机自启脚本
pm2 startup

# 按照提示执行输出的命令（通常需要 sudo）
```

---

## 前端部署

### 1. 本地构建（推荐）

#### 修改生产环境配置
编辑 `nexus-frontend/.env.production`：
```bash
# 生产环境配置
VITE_API_BASE_URL=http://your-domain.com
# 或使用 IP 地址
# VITE_API_BASE_URL=http://123.45.67.89

VITE_APP_TITLE=接口自动化测试平台
VITE_APP_VERSION=1.0.0
```

#### 构建生产版本
```bash
cd nexus-frontend
npm install
npm run build
```

构建完成后，会在 `dist` 目录生成静态文件。

#### 上传到服务器
```bash
# 在服务器创建目录
sudo mkdir -p /var/www/nexus

# 上传构建产物
scp -r dist/* user@server:/var/www/nexus/

# 设置权限
sudo chown -R www-data:www-data /var/www/nexus
sudo chmod -R 755 /var/www/nexus
```

### 2. 服务器端构建

```bash
# 上传前端源码
scp -r nexus-frontend user@server:/opt/nexus/

# 在服务器上构建
cd /opt/nexus/nexus-frontend
npm install
npm run build

# 部署到 Nginx 目录
sudo mkdir -p /var/www/nexus
sudo cp -r dist/* /var/www/nexus/
sudo chown -R www-data:www-data /var/www/nexus
```

---

## Nginx配置

### 1. 创建 Nginx 配置文件

```bash
sudo vim /etc/nginx/sites-available/nexus
```

### 2. HTTP 配置（开发/测试环境）

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 替换为你的域名或 IP

    # 访问日志
    access_log /var/log/nginx/nexus-access.log;
    error_log /var/log/nginx/nexus-error.log;

    # 前端静态文件
    location / {
        root /var/www/nexus;
        index index.html index.htm;
        try_files $uri $uri/ /index.html;
        
        # 缓存静态资源
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 30d;
            add_header Cache-Control "public, immutable";
        }
    }

    # API 反向代理
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        
        # 代理头设置
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # WebSocket 支持
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        
        # 超时设置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        
        # 缓冲设置
        proxy_buffering on;
        proxy_buffer_size 4k;
        proxy_buffers 8 4k;
    }

    # Gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript 
               application/json application/javascript application/xml+rss 
               application/atom+xml image/svg+xml;
}
```

### 3. HTTPS 配置（生产环境推荐）

#### 使用 Let's Encrypt 免费证书

```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx

# 自动配置 HTTPS
sudo certbot --nginx -d your-domain.com

# 自动续期测试
sudo certbot renew --dry-run
```

#### 手动配置 HTTPS

```nginx
# HTTP 重定向到 HTTPS
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

# HTTPS 配置
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    # SSL 证书配置
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    # SSL 安全配置
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # 访问日志
    access_log /var/log/nginx/nexus-ssl-access.log;
    error_log /var/log/nginx/nexus-ssl-error.log;

    # 前端静态文件
    location / {
        root /var/www/nexus;
        index index.html index.htm;
        try_files $uri $uri/ /index.html;
        
        # 缓存静态资源
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 30d;
            add_header Cache-Control "public, immutable";
        }
    }

    # API 反向代理
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        
        proxy_buffering on;
        proxy_buffer_size 4k;
        proxy_buffers 8 4k;
    }

    # Gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript 
               application/json application/javascript application/xml+rss 
               application/atom+xml image/svg+xml;
}
```

### 4. 启用配置

```bash
# 创建软链接启用站点
sudo ln -s /etc/nginx/sites-available/nexus /etc/nginx/sites-enabled/

# 测试配置语法
sudo nginx -t

# 重载 Nginx 配置
sudo systemctl reload nginx
# 或
sudo nginx -s reload
```

### 5. 防火墙配置

```bash
# Ubuntu/Debian (UFW)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# CentOS/RHEL (firewalld)
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

---

## 服务管理

### PM2 服务管理命令

```bash
# 查看服务状态
pm2 status
pm2 status nexus-api

# 查看日志
pm2 logs nexus-api
pm2 logs --lines 100  # 查看最近100行

# 实时查看日志
pm2 logs nexus-api --raw

# 重启服务
pm2 restart nexus-api

# 停止服务
pm2 stop nexus-api

# 删除服务
pm2 delete nexus-api

# 监控面板
pm2 monit

# 查看详细信息
pm2 describe nexus-api

# 保存进程列表
pm2 save

# 清空日志
pm2 flush
```

### Nginx 服务管理命令

```bash
# 启动 Nginx
sudo systemctl start nginx

# 停止 Nginx
sudo systemctl stop nginx

# 重启 Nginx
sudo systemctl restart nginx

# 重载配置（不中断服务）
sudo systemctl reload nginx

# 查看状态
sudo systemctl status nginx

# 测试配置语法
sudo nginx -t

# 查看 Nginx 进程
ps aux | grep nginx
```

### 一键部署脚本

创建部署脚本 `deploy.sh`：

```bash
#!/bin/bash

set -e

PROJECT_DIR="/opt/nexus"
BACKEND_DIR="$PROJECT_DIR/nexus-backend"
FRONTEND_DIR="$PROJECT_DIR/nexus-frontend"
DIST_DIR="/var/www/nexus"

echo "========================================="
echo "开始部署接口自动化测试平台"
echo "========================================="

# 拉取最新代码
echo ">>> 拉取最新代码..."
cd $PROJECT_DIR
git pull origin main

# 更新后端
echo ">>> 更新后端依赖..."
cd $BACKEND_DIR
npm install --production

# 重启后端服务
echo ">>> 重启后端服务..."
pm2 restart nexus-api

# 构建前端
echo ">>> 构建前端..."
cd $FRONTEND_DIR
npm install
npm run build

# 部署前端
echo ">>> 部署前端..."
sudo rm -rf $DIST_DIR/*
sudo cp -r dist/* $DIST_DIR/
sudo chown -R www-data:www-data $DIST_DIR

# 重载 Nginx
echo ">>> 重载 Nginx..."
sudo nginx -t && sudo systemctl reload nginx

echo "========================================="
echo "部署完成！"
echo "========================================="
echo "访问地址: http://your-domain.com"
echo "后端状态: "
pm2 status nexus-api
```

使用方式：
```bash
chmod +x deploy.sh
./deploy.sh
```

---

## 常见问题

### 1. 后端服务无法启动

**问题**: PM2 启动失败或立即退出

**解决方案**:
```bash
# 查看错误日志
pm2 logs nexus-api --err

# 检查端口占用
lsof -i:3000
netstat -tunlp | grep 3000

# 检查数据库连接
mysql -u nexus -p -h localhost bittap_apiauto

# 检查环境变量
cd /opt/nexus/nexus-backend
cat .env

# 手动启动测试
node index.js
```

### 2. 前端页面无法访问

**问题**: 访问前端显示 404 或空白页

**解决方案**:
```bash
# 检查 Nginx 配置
sudo nginx -t

# 检查文件权限
ls -la /var/www/nexus

# 检查 Nginx 错误日志
sudo tail -f /var/log/nginx/nexus-error.log

# 检查前端构建产物
ls -la /var/www/nexus/

# 检查浏览器控制台错误
# 按 F12 打开开发者工具查看 Console 和 Network
```

### 3. API 请求失败

**问题**: 前端请求后端 API 返回 502 或超时

**解决方案**:
```bash
# 检查后端服务状态
pm2 status nexus-api

# 检查后端是否监听 3000 端口
netstat -tunlp | grep 3000

# 测试后端 API
curl http://localhost:3000/api/health

# 检查 Nginx 反向代理配置
sudo nginx -t

# 查看 Nginx 错误日志
sudo tail -f /var/log/nginx/nexus-error.log

# 检查防火墙
sudo ufw status
```

### 4. 数据库连接失败

**问题**: 后端无法连接 MySQL

**解决方案**:
```bash
# 检查 MySQL 服务状态
sudo systemctl status mysql

# 测试数据库连接
mysql -u nexus -p -h localhost bittap_apiauto

# 检查数据库用户权限
mysql -u root -p
SHOW GRANTS FOR 'nexus'@'localhost';

# 检查 .env 配置
cat /opt/nexus/nexus-backend/.env | grep DB_

# 查看 MySQL 错误日志
sudo tail -f /var/log/mysql/error.log
```

### 5. PM2 进程自动重启

**问题**: 后端服务频繁重启

**解决方案**:
```bash
# 查看重启次数
pm2 status

# 查看错误日志
pm2 logs nexus-api --err --lines 200

# 检查内存使用
pm2 monit

# 增加内存限制
pm2 start index.js --name nexus-api --max-memory-restart 2G

# 或修改 ecosystem.config.js
# max_memory_restart: '2G'
```

### 6. Nginx 502 Bad Gateway

**问题**: Nginx 返回 502 错误

**解决方案**:
```bash
# 检查后端服务是否运行
pm2 status nexus-api

# 检查端口监听
netstat -tunlp | grep 3000

# 检查 SELinux (CentOS)
getenforce
# 如果是 Enforcing，临时关闭测试
sudo setenforce 0

# 检查 Nginx 配置
sudo nginx -t

# 查看 Nginx 错误日志
sudo tail -f /var/log/nginx/nexus-error.log
```

### 7. WebSocket 连接失败

**问题**: 实时日志或通知功能不工作

**解决方案**:
```nginx
# 确保 Nginx 配置包含 WebSocket 支持
location /api/ {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    
    # WebSocket 必需配置
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    
    # 超时设置（WebSocket 需要较长超时）
    proxy_read_timeout 86400;
}
```

### 8. 跨域问题

**问题**: 浏览器控制台显示 CORS 错误

**解决方案**:
```bash
# 检查后端 CORS 配置
# nexus-backend/index.js 中已配置 cors 中间件

# 或在 Nginx 中添加 CORS 头
location /api/ {
    add_header 'Access-Control-Allow-Origin' '*' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization' always;
    
    if ($request_method = 'OPTIONS') {
        return 204;
    }
    
    proxy_pass http://localhost:3000;
}
```

---

## 性能优化建议

### 1. 后端优化
```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'nexus-api',
    script: './index.js',
    instances: 'max',  // 使用所有 CPU 核心
    exec_mode: 'cluster',  // 集群模式
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=2048'
  }]
}
```

### 2. Nginx 优化
```nginx
# 在 http 块中添加
http {
    # 开启文件缓存
    open_file_cache max=1000 inactive=20s;
    open_file_cache_valid 30s;
    open_file_cache_min_uses 2;
    open_file_cache_errors on;
    
    # 连接优化
    keepalive_timeout 65;
    keepalive_requests 100;
    
    # 启用 gzip
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript 
               application/json application/javascript application/xml+rss;
}
```

### 3. MySQL 优化
```sql
-- 创建索引提升查询性能
CREATE INDEX idx_test_case_created_at ON test_cases(created_at);
CREATE INDEX idx_test_report_created_at ON test_reports(created_at);
CREATE INDEX idx_test_task_status ON test_tasks(status);
```

---

## 监控和日志

### 1. PM2 监控
```bash
# 实时监控
pm2 monit

# Web 监控界面（需要注册 pm2.io）
pm2 io
```

### 2. 日志管理
```bash
# 日志轮转配置
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

### 3. Nginx 日志分析
```bash
# 安装 GoAccess 日志分析工具
sudo apt install goaccess

# 分析访问日志
goaccess /var/log/nginx/nexus-access.log -o /var/www/nexus/report.html --log-format=COMBINED
```

---

## 备份策略

### 1. 数据库备份脚本
```bash
#!/bin/bash
BACKUP_DIR="/backup/mysql"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="bittap_apiauto"

mkdir -p $BACKUP_DIR

mysqldump -u nexus -p'your_password' $DB_NAME | gzip > $BACKUP_DIR/${DB_NAME}_${DATE}.sql.gz

# 删除7天前的备份
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "Backup completed: ${DB_NAME}_${DATE}.sql.gz"
```

### 2. 定时备份（Crontab）
```bash
# 编辑定时任务
crontab -e

# 每天凌晨2点备份
0 2 * * * /opt/nexus/scripts/backup-db.sh >> /var/log/nexus/backup.log 2>&1
```

---

## 安全建议

1. **修改默认端口**: 更改后端默认端口 3000
2. **数据库安全**: 使用强密码，限制远程访问
3. **防火墙**: 只开放必要端口（80, 443, 22）
4. **HTTPS**: 生产环境必须使用 HTTPS
5. **定期更新**: 定期更新 Node.js、npm 依赖包
6. **日志审计**: 定期检查访问日志和错误日志
7. **备份验证**: 定期测试备份恢复流程

---

## 联系支持

如有部署问题，请联系：
- 项目地址: [GitHub Repository URL]
- 技术支持: [support@email.com]

---

**文档版本**: v1.0.0  
**最后更新**: 2026-04-09
