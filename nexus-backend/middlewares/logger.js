/**
 * HTTP 请求日志中间件
 * 记录所有 HTTP 请求的详细信息
 */
const { httpLogger } = require('../utils/logger');

/**
 * HTTP 请求日志中间件
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 * @param {Function} next - 下一个中间件
 */
function httpLoggerMiddleware(req, res, next) {
  const startTime = Date.now();
  const requestId = generateRequestId();

  // 在请求对象上附加请求 ID，方便后续追踪
  req.requestId = requestId;

  // 记录请求开始
  httpLogger.info('HTTP Request Started', {
    requestId,
    method: req.method,
    path: req.path,
    query: req.query,
    ip: req.ip,
    userAgent: req.get('user-agent')
  });

  // 监听响应结束事件
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    
    // 记录响应信息
    const logData = {
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip
    };

    // 根据状态码选择日志等级
    if (res.statusCode >= 500) {
      httpLogger.error('HTTP Request Failed', logData);
    } else if (res.statusCode >= 400) {
      httpLogger.warn('HTTP Client Error', logData);
    } else {
      httpLogger.info('HTTP Request Completed', logData);
    }
  });

  // 监听错误事件
  res.on('error', (error) => {
    const duration = Date.now() - startTime;
    httpLogger.error('HTTP Response Error', {
      requestId,
      method: req.method,
      path: req.path,
      duration: `${duration}ms`,
      error: error.message,
      stack: error.stack
    });
  });

  next();
}

/**
 * 生成请求 ID
 * @returns {string} 请求 ID
 */
function generateRequestId() {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 8);
  return `${timestamp}-${randomPart}`;
}

/**
 * 请求详情日志装饰器
 * 用于在控制器中记录详细的请求信息
 * @param {Object} req - Express 请求对象
 * @param {string} action - 操作描述
 * @param {Object} data - 附加数据
 */
function logRequestDetails(req, action, data = {}) {
  httpLogger.debug(`Request Details: ${action}`, {
    requestId: req.requestId,
    userId: req.user?.id,
    ...data
  });
}

module.exports = {
  httpLoggerMiddleware,
  generateRequestId,
  logRequestDetails
};
