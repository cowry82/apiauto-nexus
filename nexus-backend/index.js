// 导入必要的模块
const express = require('express');           // Express Web 框架
const cors = require('cors');                 // CORS 跨域中间件
const path = require('path');                 // 路径处理
const sequelize = require('./config/database').app;  // 数据库连接实例
const routes = require('./routes');           // 路由配置
const { defaultLogger, databaseLogger } = require('./utils/logger'); // 日志系统
const { httpLoggerMiddleware } = require('./middlewares/logger'); // HTTP 日志中间件
const { setupDatabaseLogger } = require('./middlewares/databaseLogger'); // 数据库日志中间件
require('dotenv').config({ path: './config/.env' });                   // 加载环境变量配置

// 进程级别的错误处理
process.on('uncaughtException', (error) => {
  defaultLogger.error('未捕获的异常，进程将退出', {
    error: error.message,
    stack: error.stack
  });
  // 记录错误后优雅退出
  setTimeout(() => process.exit(1), 1000);
});

process.on('unhandledRejection', (reason, promise) => {
  defaultLogger.error('未处理的 Promise 拒绝', {
    reason: reason instanceof Error ? reason.message : reason,
    stack: reason instanceof Error ? reason.stack : undefined
  });
});

// 优雅关闭
const gracefulShutdown = async (signal) => {
  defaultLogger.info(`收到 ${signal} 信号，开始优雅关闭...`);
  try {
    await sequelize.close();
    defaultLogger.info('数据库连接已关闭');
  } catch (error) {
    defaultLogger.error('关闭数据库连接失败', { error: error.message });
  }
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// 创建 Express 应用
const app = express();
// 配置服务端口，默认 3000
const PORT = process.env.PORT || 3000;

// 初始化日志系统
defaultLogger.info('=== 应用启动 ===', {
  env: process.env.NODE_ENV || 'development',
  port: PORT,
  logLevel: process.env.LOG_LEVEL || 'INFO'
});

// 初始化数据库日志
setupDatabaseLogger(sequelize);

// 配置中间件
// 配置 Content Security Policy (CSP) - 必须在 CORS 之前
app.use((req, res, next) => {
  // 开发环境：允许所有来源
  res.setHeader('Content-Security-Policy', 
    "default-src 'self' data: blob:; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' *; " +
    "style-src 'self' 'unsafe-inline' *; " +
    "connect-src 'self' *; " +
    "font-src 'self' data: *; " +
    "img-src 'self' data: blob: *; " +
    "frame-src 'self' *;"
  );
  next();
});

// 配置 CORS 跨域，允许前端访问
app.use(cors({
  origin: function(origin, callback) {
    // 允许没有 origin 的请求（如 Postman、curl 等）
    if (!origin) {
      return callback(null, true);
    }
    
    // 开发环境允许所有 localhost 和 127.0.0.1 的请求
    const allowedOrigins = [
      'http://localhost:8080',
      'http://127.0.0.1:8080',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:3000',
      'http://127.0.0.1:3000'
    ];
    
    // 生产环境：允许所有来源
    if (process.env.NODE_ENV === 'production') {
      callback(null, true);
    } 
    // 开发环境：如果 origin 包含 localhost 或 127.0.0.1，都允许
    else if (allowedOrigins.indexOf(origin) !== -1 || 
             origin.includes('localhost') || 
             origin.includes('127.0.0.1')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With', 'X-Chrome-Extension'],
  credentials: true,  // 允许携带凭证（如 cookie、token）
  maxAge: 86400  // 预检请求缓存一天
}));
app.use(express.json());                      // 解析 JSON 格式请求体
app.use(express.urlencoded({ extended: true }));  // 解析 URL-encoded 格式请求体

// 注册 HTTP 请求日志中间件
app.use(httpLoggerMiddleware);

// 注册 API 路由，所有/api/*的请求都由 routes 处理
app.use('/api', routes);

// 配置静态文件服务（生产环境）
const frontendDist = path.join(__dirname, '../nexus-frontend/dist');
app.use(express.static(frontendDist));

// 健康检查接口，用于监控服务状态
app.get('/health', (req, res) => {
  // 确保健康检查接口也有正确的 CORS 头
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS,PATCH');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,Accept,Origin,X-Requested-With');
  res.status(200).json({ status: 'ok' });
});

// 处理 Vue Router 的 history 模式 - 所有非 API 路由都返回 index.html
app.get('/{*path}', (req, res, next) => {
  // 如果是 API 请求，跳过
  if (req.path.startsWith('/api')) {
    return next();
  }
  // 如果是健康检查接口，跳过
  if (req.path === '/health') {
    return next();
  }
  // 返回前端的 index.html
  res.sendFile(path.join(frontendDist, 'index.html'));
});

/**
 * 启动服务器
 * 先启动 HTTP 服务，然后异步连接数据库
 */
const startServer = async () => {
  // 启动 HTTP 服务器监听
  app.listen(PORT, () => {
    defaultLogger.info('HTTP 服务器启动成功', {
      port: PORT,
      health: `http://localhost:${PORT}/health`
    });
  });
  
  // 异步连接数据库，不阻塞服务启动
  (async () => {
    try {
      await sequelize.authenticate();
      defaultLogger.info('数据库连接成功', {
        database: sequelize.config.database,
        host: sequelize.config.host
      });
      
      // 初始化定时任务调度器
      const schedulerService = require('./services/SchedulerService');
      await schedulerService.init();
    } catch (error) {
      defaultLogger.error('数据库连接失败', {
        error: error.message,
        stack: error.stack
      });
    }
  })();
};

// 执行服务器启动
startServer();