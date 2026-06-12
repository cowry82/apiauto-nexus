/**
 * 日志工具模块
 * 提供统一的日志管理功能，支持多级日志、文件输出、控制台输出
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', 'config', '.env') });

// 日志等级
const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
  TRACE: 4
};

// 日志等级名称映射
const LOG_LEVEL_NAMES = {
  0: 'ERROR',
  1: 'WARN',
  2: 'INFO',
  3: 'DEBUG',
  4: 'TRACE'
};

// 日志等级颜色（控制台输出用）
const LOG_COLORS = {
  ERROR: '\x1b[31m', // 红色
  WARN: '\x1b[33m',  // 黄色
  INFO: '\x1b[36m',  // 青色
  DEBUG: '\x1b[32m', // 绿色
  TRACE: '\x1b[90m'  // 灰色
};

// 重置颜色
const RESET = '\x1b[0m';

/**
 * Logger 类 - 日志记录器
 */
class Logger {
  /**
   * 构造函数
   * @param {string} name - 日志器名称
   * @param {Object} options - 配置选项
   */
  constructor(name = 'default', options = {}) {
    this.name = name;
    this.options = {
      level: options.level || process.env.LOG_LEVEL || 'INFO',
      console: options.console !== false,
      file: options.file !== false,
      logDir: options.logDir || path.join(__dirname, '../logs'),
      maxFiles: options.maxFiles || 7,
      timestamp: options.timestamp !== false,
      ...options
    };

    // 确保日志目录存在
    if (this.options.file) {
      this.ensureLogDirectory();
    }

    // 当前日志等级
    this.currentLevel = LOG_LEVELS[this.options.level] || LOG_LEVELS.INFO;
  }

  /**
   * 确保日志目录存在
   */
  ensureLogDirectory() {
    if (!fs.existsSync(this.options.logDir)) {
      fs.mkdirSync(this.options.logDir, { recursive: true });
    }
  }

  /**
   * 获取日志文件名（按日期分割）
   * @returns {string} 日志文件名
   */
  getLogFileName() {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    return path.join(this.options.logDir, `${dateStr}.log`);
  }

  /**
   * 格式化日志消息
   * @param {string} level - 日志等级
   * @param {string} message - 日志消息
   * @param {Object} meta - 附加信息
   * @returns {string} 格式化后的日志
   */
  formatMessage(level, message, meta = {}) {
    const timestamp = this.options.timestamp 
      ? new Date().toISOString() 
      : '';
    
    const metaStr = Object.keys(meta).length > 0 
      ? ` ${JSON.stringify(meta)}` 
      : '';

    return `[${timestamp}] [${level}] [${this.name}] ${message}${metaStr}`;
  }

  /**
   * 写入日志到文件
   * @param {string} message - 日志消息
   */
  writeToFile(message) {
    if (!this.options.file) return;

    try {
      const logFile = this.getLogFileName();
      fs.appendFileSync(logFile, message + '\n');
      this.cleanupOldLogs();
    } catch (error) {
      console.error('写入日志文件失败:', error);
    }
  }

  /**
   * 清理旧的日志文件
   */
  cleanupOldLogs() {
    try {
      if (!fs.existsSync(this.options.logDir)) return;

      const files = fs.readdirSync(this.options.logDir)
        .filter(file => file.endsWith('.log'))
        .map(file => ({
          name: file,
          time: fs.statSync(path.join(this.options.logDir, file)).mtime.getTime()
        }))
        .sort((a, b) => b.time - a.time);

      // 删除超过 maxFiles 的旧日志
      if (files.length > this.options.maxFiles) {
        files.slice(this.options.maxFiles).forEach(file => {
          fs.unlinkSync(path.join(this.options.logDir, file.name));
        });
      }
    } catch (error) {
      console.error('清理日志文件失败:', error);
    }
  }

  /**
   * 输出日志到控制台
   * @param {string} level - 日志等级
   * @param {string} message - 日志消息
   */
  outputToConsole(level, message) {
    if (!this.options.console) return;

    const color = LOG_COLORS[level] || '';
    console.log(color + message + RESET);
  }

  /**
   * 记录日志
   * @param {string} level - 日志等级
   * @param {string} message - 日志消息
   * @param {Object} meta - 附加信息
   */
  log(level, message, meta = {}) {
    const levelValue = LOG_LEVELS[level];
    if (levelValue === undefined || levelValue > this.currentLevel) {
      return;
    }

    const formattedMessage = this.formatMessage(level, message, meta);

    // 输出到控制台
    this.outputToConsole(level, formattedMessage);

    // 写入文件
    this.writeToFile(formattedMessage);
  }

  /**
   * 记录 ERROR 级别日志
   * @param {string} message - 日志消息
   * @param {Object} meta - 附加信息
   */
  error(message, meta = {}) {
    this.log('ERROR', message, meta);
  }

  /**
   * 记录 WARN 级别日志
   * @param {string} message - 日志消息
   * @param {Object} meta - 附加信息
   */
  warn(message, meta = {}) {
    this.log('WARN', message, meta);
  }

  /**
   * 记录 INFO 级别日志
   * @param {string} message - 日志消息
   * @param {Object} meta - 附加信息
   */
  info(message, meta = {}) {
    this.log('INFO', message, meta);
  }

  /**
   * 记录 DEBUG 级别日志
   * @param {string} message - 日志消息
   * @param {Object} meta - 附加信息
   */
  debug(message, meta = {}) {
    this.log('DEBUG', message, meta);
  }

  /**
   * 记录 TRACE 级别日志
   * @param {string} message - 日志消息
   * @param {Object} meta - 附加信息
   */
  trace(message, meta = {}) {
    this.log('TRACE', message, meta);
  }

  /**
   * 设置日志等级
   * @param {string} level - 日志等级
   */
  setLevel(level) {
    const levelValue = LOG_LEVELS[level];
    if (levelValue !== undefined) {
      this.currentLevel = levelValue;
      this.options.level = level;
      this.info(`日志等级已设置为 ${level}`);
    } else {
      this.warn(`无效的日志等级：${level}`);
    }
  }

  /**
   * 获取当前日志等级
   * @returns {string} 当前日志等级
   */
  getLevel() {
    return LOG_LEVEL_NAMES[this.currentLevel] || 'INFO';
  }
}

/**
 * 创建日志器实例
 * @param {string} name - 日志器名称
 * @param {Object} options - 配置选项
 * @returns {Logger} 日志器实例
 */
function createLogger(name = 'default', options = {}) {
  return new Logger(name, options);
}

// 创建默认日志器
const defaultLogger = createLogger('default', {
  level: process.env.LOG_LEVEL || 'INFO',
  console: true,
  file: true
});

// 创建业务日志器
const businessLogger = createLogger('business', {
  level: process.env.LOG_LEVEL || 'INFO',
  console: true,
  file: true
});

// 创建数据库日志器
const databaseLogger = createLogger('database', {
  level: process.env.LOG_LEVEL || 'INFO',
  console: true,
  file: true
});

// 创建 HTTP 请求日志器
const httpLogger = createLogger('http', {
  level: process.env.LOG_LEVEL || 'INFO',
  console: true,
  file: true
});

// 创建签名日志器
const signerLogger = createLogger('signer', {
  level: process.env.LOG_LEVEL || 'INFO',
  console: true,
  file: true
});

// 导出
module.exports = {
  Logger,
  createLogger,
  defaultLogger,
  businessLogger,
  databaseLogger,
  httpLogger,
  signerLogger,
  LOG_LEVELS
};
