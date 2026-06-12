/**
 * Sequelize 数据库日志插件
 * 记录所有数据库操作的详细信息
 */
const { databaseLogger } = require('../utils/logger');

/**
 * 数据库日志配置
 * @param {Object} sequelize - Sequelize 实例
 */
function setupDatabaseLogger(sequelize) {
  // 配置 Sequelize 日志
  sequelize.options.logging = (sql, timing) => {
    databaseLogger.debug('SQL Executed', {
      sql,
      timing: timing ? `${timing}ms` : undefined
    });
  };

  // 监听 Sequelize 事件
  sequelize.addHook('beforeConnect', (config) => {
    databaseLogger.info('Database Connecting', {
      host: config.host,
      database: config.database,
      user: config.user
    });
  });

  sequelize.addHook('afterConnect', (connection, config) => {
    databaseLogger.info('Database Connected', {
      host: config.host,
      database: config.database
    });
  });

  sequelize.addHook('beforeDisconnect', (connection) => {
    databaseLogger.debug('Database Disconnecting');
  });

  sequelize.addHook('afterDisconnect', (connection) => {
    databaseLogger.debug('Database Disconnected');
  });

  // 监听查询错误
  sequelize.addHook('afterBulkSync', (options) => {
    if (options.transaction && options.transaction.errors) {
      options.transaction.errors.forEach(error => {
        databaseLogger.error('Database Sync Error', {
          error: error.message,
          stack: error.stack
        });
      });
    }
  });
}

/**
 * 数据库操作日志装饰器
 * @param {string} operation - 操作类型 (CREATE, UPDATE, DELETE, QUERY)
 * @param {string} model - 模型名称
 * @param {Object} data - 操作数据
 * @param {number} duration - 执行耗时（毫秒）
 */
function logDatabaseOperation(operation, model, data, duration = 0) {
  const logData = {
    operation,
    model,
    duration: duration ? `${duration}ms` : undefined,
    ...data
  };

  switch (operation) {
    case 'CREATE':
    case 'UPDATE':
    case 'DELETE':
      databaseLogger.info(`Database ${operation}`, logData);
      break;
    case 'QUERY':
      databaseLogger.debug(`Database ${operation}`, logData);
      break;
    case 'ERROR':
      databaseLogger.error(`Database ${operation}`, logData);
      break;
    default:
      databaseLogger.info(`Database ${operation}`, logData);
  }
}

module.exports = {
  setupDatabaseLogger,
  logDatabaseOperation
};
