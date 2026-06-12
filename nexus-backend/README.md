# 接口自动化平台后端

基于 Node.js + Express + Sequelize 的接口自动化测试平台后端服务。

## 技术栈

- **运行时**: Node.js
- **框架**: Express 5
- **ORM**: Sequelize 6
- **数据库**: MySQL 8
- **进程管理**: PM2
- **HTTP 客户端**: Axios
- **WebSocket**: ws
- **工具库**: uuid, dotenv, cors

## 项目结构

```
nexus-backend/
├── config/              # 配置文件
│   ├── database.js     # 数据库配置（应用数据库 + 业务数据库）
│   └── env.json        # 环境变量配置
├── controllers/         # 控制器层
│   ├── ApiController.js
│   ├── EnvironmentController.js
│   ├── ProjectController.js
│   ├── TestCaseController.js
│   ├── TestPlanController.js
│   └── TestReportController.js
├── models/             # 数据模型
│   ├── Api.js
│   ├── Environment.js
│   ├── Project.js
│   ├── TestCase.js
│   ├── TestPlan.js
│   ├── TestReport.js
│   └── index.js        # 模型关联配置
├── routes/             # 路由配置
│   └── index.js
├── services/           # 服务层
│   ├── APIClient.js    # API 请求客户端
│   ├── LarkNotifier.js # Lark 通知服务
│   ├── PriceManager.js # 价格管理服务
│   └── SpotAPIClient.js# Spot API 客户端
├── signers/            # 签名服务
│   ├── FrontendSigner.js
│   ├── OpenAPISigner.js
│   ├── SignManager.js
│   ├── Signer.js
│   └── index.js
├── .env                # 环境变量
├── index.js            # 主入口文件
├── init.sql            # 数据库初始化脚本
├── configLoader.js     # 配置加载器
├── package.json
└── README.md
```

## 快速开始

### 1. 安装依赖

```bash
cd nexus-backend
npm install
```

### 2. 配置数据库

编辑 `config/database.js` 文件，配置 MySQL 连接信息：

```javascript
// 应用数据库（测试平台自用）
host: '10.15.145.218',
port: 3306,
database: 'bittap_apiauto',
username: 'bittap_apiauto',
password: 'X0rJS4xGqWEftDQKlJouG87A'

// 业务数据库（断言验证用）
host: 'mysql-futures.test-bit.net',
port: 3306,
database: 'futures_trade',
username: 'admin',
password: '2MDu0nFuoPCz2ajxARe67fYT'
```

### 3. 初始化数据库

```bash
mysql -h 10.15.145.218 -u bittap_apiauto -p < init.sql
```

### 4. 配置环境变量

编辑 `.env` 文件：

```env
PORT=3000
NODE_ENV=development
```

### 5. 启动服务

#### 使用启动脚本（推荐）
```bash
./start.sh
```

#### 开发模式
```bash
npm start
# 或
npm run dev
```

#### 生产模式（使用 PM2）
```bash
npm run pm2-start
```

#### 查看状态
```bash
npm run pm2-status
```

#### 重启服务
```bash
npm run pm2-restart
```

#### 停止服务
```bash
npm run pm2-stop
```

服务启动后访问：http://localhost:3000

## API 接口

### 健康检查
```bash
GET http://localhost:3000/health
```

### 项目管理
```bash
POST   /api/projects          # 创建项目
GET    /api/projects          # 获取所有项目
GET    /api/projects/:id      # 获取单个项目
PUT    /api/projects/:id      # 更新项目
DELETE /api/projects/:id      # 删除项目
```

### 环境管理
```bash
POST   /api/environments                    # 创建环境
GET    /api/projects/:projectId/environments # 获取项目的所有环境
GET    /api/environments/:id                # 获取单个环境
PUT    /api/environments/:id                # 更新环境
DELETE /api/environments/:id                # 删除环境
```

### API 管理
```bash
POST   /api/apis                 # 创建 API
GET    /api/projects/:projectId/apis # 获取项目的所有 API
GET    /api/apis/:id             # 获取单个 API
PUT    /api/apis/:id             # 更新 API
DELETE /api/apis/:id             # 删除 API
```

### 测试用例管理
```bash
POST   /api/test-cases              # 创建测试用例
GET    /api/apis/:apiId/test-cases  # 获取 API 的所有测试用例
GET    /api/test-cases/:id          # 获取单个测试用例
PUT    /api/test-cases/:id          # 更新测试用例
DELETE /api/test-cases/:id          # 删除测试用例
POST   /api/test-cases/:id/execute  # 执行测试用例
```

### 测试计划管理
```bash
POST   /api/test-plans              # 创建测试计划
GET    /api/projects/:projectId/test-plans # 获取项目的所有测试计划
GET    /api/test-plans/:id          # 获取单个测试计划
PUT    /api/test-plans/:id          # 更新测试计划
DELETE /api/test-plans/:id          # 删除测试计划
POST   /api/test-plans/:id/execute  # 执行测试计划
```

### 测试报告管理
```bash
POST   /api/test-reports              # 创建测试报告
GET    /api/test-plans/:testPlanId/test-reports # 获取测试计划的所有报告
GET    /api/test-reports/:id          # 获取单个测试报告
DELETE /api/test-reports/:id          # 删除测试报告
```

## 核心功能

### 1. 测试用例执行
- 支持自定义 HTTP 方法（GET/POST/PUT/DELETE/PATCH）
- 支持业务数据库断言
- 支持多种断言类型（statusCode、jsonPath、db_assertion）
- 自动获取关联 API 的环境配置

### 2. 签名服务
- OpenAPI 签名（后端服务间调用）
- Frontend 签名（前端客户端调用）
- 支持 HMAC-SHA256 签名算法

### 3. 价格管理
- WebSocket 实时获取标记价格
- 价格缓存机制
- 订单价格计算（买单/卖单）

### 4. Lark 通知
- 测试报告通知
- 任务失败通知
- 系统警告通知

## 数据库模型关系

```
Project (项目)
├── Environment (环境配置)
├── Api (API 接口)
│   └── TestCase (测试用例)
├── TestPlan (测试计划)
│   └── TestReport (测试报告)
```

## 配置说明

### 数据库配置 (config/database.js)

支持双数据库配置：
1. **应用数据库**: 存储测试平台自身数据
2. **业务数据库**: 用于业务数据查询和断言验证

### 环境变量 (.env)

```env
PORT=3000           # 服务端口
NODE_ENV=development # 运行环境
```

### Lark 配置 (config/env.json)

```json
{
  "lark": {
    "webhook": "https://open.feishu.cn/open-apis/bot/v2/hook/xxx",
    "enabled": true
  }
}
```

## 开发指南

### 添加新的 API 接口

1. 在 `controllers/` 目录创建控制器文件
2. 在 `routes/index.js` 添加路由
3. 在 `models/` 目录创建数据模型（如需要）

### 添加新的数据模型

1. 在 `models/` 目录创建模型文件
2. 在 `models/index.js` 添加模型关联
3. 运行服务自动同步数据库结构

### 调试

```bash
# 查看详细日志
export DEBUG=*
npm start

# 使用 PM2 查看日志
pm2 logs nexus-api
```

## 测试

```bash
npm test
```

## 部署

### 使用 PM2 部署

```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start index.js --name nexus-api

# 设置开机自启
pm2 startup
pm2 save
```

### Docker 部署（可选）

```bash
docker build -t nexus-backend .
docker run -d -p 3000:3000 nexus-backend
```

## 常见问题

### 数据库连接失败
检查 `config/database.js` 中的连接配置，确保网络可达。

### 端口被占用
修改 `.env` 文件中的 `PORT` 值。

### PM2 启动失败
检查 Node.js 版本，确保已安装所有依赖。

## 性能优化

1. 使用数据库连接池
2. 启用 Redis 缓存（价格数据）
3. 使用 PM2 集群模式
4. 配置 Nginx 反向代理

## 安全建议

1. 生产环境使用强密码
2. 启用 HTTPS
3. 配置防火墙
4. 定期备份数据库
5. 限制 API 访问频率

## 日志管理

```bash
# 查看 PM2 日志
pm2 logs nexus-api --lines 1000

# 清空日志
pm2 flush
```

## 监控

```bash
# 查看服务状态
pm2 status

# 查看详细信息
pm2 show nexus-api

# 监控 CPU/内存
pm2 monit
```

## 许可证

MIT

## 联系方式

如有问题，请联系开发团队。
