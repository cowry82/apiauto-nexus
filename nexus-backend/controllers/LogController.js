/**
 * 日志管理控制器
 * 提供日志查询、日志等级配置等功能
 */
const fs = require('fs');
const path = require('path');
const { defaultLogger, LOG_LEVELS } = require('../utils/logger');

/**
 * 获取日志文件列表
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getLogFiles = async (req, res) => {
  try {
    const logDir = path.join(__dirname, '../logs');
    
    if (!fs.existsSync(logDir)) {
      return res.json({ files: [], total: 0 });
    }

    const files = fs.readdirSync(logDir)
      .filter(file => file.endsWith('.log'))
      .map(file => {
        const filePath = path.join(logDir, file);
        const stats = fs.statSync(filePath);
        return {
          name: file,
          size: stats.size,
          createdAt: stats.birthtime,
          modifiedAt: stats.mtime
        };
      })
      .sort((a, b) => b.modifiedAt - a.modifiedAt);

    res.json({
      files,
      total: files.length,
      logDir
    });
  } catch (error) {
    defaultLogger.error('获取日志文件列表失败', {
      error: error.message,
      stack: error.stack
    });
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取日志文件内容
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getLogFileContent = async (req, res) => {
  try {
    const { filename } = req.params;
    const { lines = 100, filter } = req.query;
    
    // 安全验证：防止路径遍历攻击
    if (filename.includes('..') || filename.includes('/')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    const logDir = path.join(__dirname, '../logs');
    const filePath = path.join(logDir, filename);

    // 验证文件是否存在
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    // 验证文件是否在日志目录内
    const realPath = fs.realpathSync(filePath);
    if (!realPath.startsWith(logDir)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // 读取文件内容
    let content = fs.readFileSync(filePath, 'utf-8');
    
    // 按行分割
    let logLines = content.split('\n').filter(line => line.trim());
    
    // 应用过滤器
    if (filter) {
      logLines = logLines.filter(line => line.includes(filter));
    }

    // 限制行数
    const total = logLines.length;
    const start = Math.max(0, logLines.length - lines);
    logLines = logLines.slice(start);

    res.json({
      filename,
      lines: logLines,
      total,
      showLines: logLines.length
    });
  } catch (error) {
    defaultLogger.error('获取日志文件内容失败', {
      filename: req.params.filename,
      error: error.message,
      stack: error.stack
    });
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取当前日志等级
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getLogLevel = async (req, res) => {
  try {
    res.json({
      level: process.env.LOG_LEVEL || 'INFO',
      availableLevels: Object.keys(LOG_LEVELS)
    });
  } catch (error) {
    defaultLogger.error('获取日志等级失败', {
      error: error.message,
      stack: error.stack
    });
    res.status(500).json({ error: error.message });
  }
};

/**
 * 设置日志等级（仅当前运行期有效）
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.setLogLevel = async (req, res) => {
  try {
    const { level } = req.body;
    
    if (!LOG_LEVELS[level]) {
      return res.status(400).json({
        error: 'Invalid log level',
        availableLevels: Object.keys(LOG_LEVELS)
      });
    }

    // 更新环境变量
    process.env.LOG_LEVEL = level;
    
    // 更新默认日志器等级
    defaultLogger.setLevel(level);

    defaultLogger.info('日志等级已更新', { level });
    
    res.json({
      success: true,
      level,
      message: '日志等级已更新（仅当前运行期有效）'
    });
  } catch (error) {
    defaultLogger.error('设置日志等级失败', {
      level: req.body.level,
      error: error.message,
      stack: error.stack
    });
    res.status(500).json({ error: error.message });
  }
};

/**
 * 搜索日志
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.searchLogs = async (req, res) => {
  try {
    const { keyword, level, startDate, endDate, limit = 100 } = req.query;
    const logDir = path.join(__dirname, '../logs');
    
    if (!fs.existsSync(logDir)) {
      return res.json({ results: [], total: 0 });
    }

    const results = [];
    const files = fs.readdirSync(logDir).filter(file => file.endsWith('.log'));
    
    // 日期范围过滤
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    for (const file of files) {
      const filePath = path.join(logDir, file);
      const stats = fs.statSync(filePath);
      
      // 按日期过滤
      if (start && stats.mtime < start) continue;
      if (end && stats.mtime > end) continue;

      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split('\n').filter(line => line.trim());
      
      for (const line of lines) {
        // 按关键字过滤
        if (keyword && !line.includes(keyword)) continue;
        
        // 按日志等级过滤
        if (level && !line.includes(`[${level}]`)) continue;

        results.push({
          file,
          line,
          timestamp: stats.mtime
        });

        // 限制结果数量
        if (results.length >= limit) {
          break;
        }
      }

      if (results.length >= limit) break;
    }

    res.json({
      results,
      total: results.length,
      query: { keyword, level, startDate, endDate, limit }
    });
  } catch (error) {
    defaultLogger.error('搜索日志失败', {
      error: error.message,
      stack: error.stack
    });
    res.status(500).json({ error: error.message });
  }
};

/**
 * 清理日志文件
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.cleanupLogs = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const logDir = path.join(__dirname, '../logs');
    
    if (!fs.existsSync(logDir)) {
      return res.json({ deleted: 0, message: '日志目录不存在' });
    }

    const now = Date.now();
    const maxAge = days * 24 * 60 * 60 * 1000;
    let deleted = 0;

    const files = fs.readdirSync(logDir).filter(file => file.endsWith('.log'));
    
    for (const file of files) {
      const filePath = path.join(logDir, file);
      const stats = fs.statSync(filePath);
      
      if (now - stats.mtime.getTime() > maxAge) {
        fs.unlinkSync(filePath);
        deleted++;
        defaultLogger.info('清理旧日志文件', { file, age: now - stats.mtime.getTime() });
      }
    }

    defaultLogger.info('日志清理完成', { deleted, days });
    
    res.json({
      success: true,
      deleted,
      message: `已清理 ${deleted} 个 ${days} 天前的日志文件`
    });
  } catch (error) {
    defaultLogger.error('清理日志文件失败', {
      error: error.message,
      stack: error.stack
    });
    res.status(500).json({ error: error.message });
  }
};
