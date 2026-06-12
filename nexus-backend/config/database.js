const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

/**
 * 从环境变量读取数据库配置
 * 支持不同环境使用不同配置，避免硬编码
 */

/**
 * 应用数据库配置
 * 测试平台自用数据库，用于存储测试用例、测试计划、测试报告等数据
 */
const appDbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bittap_apiauto',
  charset: 'utf8mb4'
};

/**
 * 业务数据库配置
 * 业务数据库，用于接口测试时的数据断言验证
 */
const businessDbConfig = {
  host: process.env.BUSINESS_DB_HOST || process.env.BIZ_DB_HOST || 'localhost',
  port: parseInt(process.env.BUSINESS_DB_PORT || process.env.BIZ_DB_PORT) || 3306,
  user: process.env.BUSINESS_DB_USER || process.env.BIZ_DB_USER || 'root',
  password: process.env.BUSINESS_DB_PASSWORD || process.env.BIZ_DB_PASSWORD || '',
  database: process.env.BUSINESS_DB_NAME || process.env.BIZ_DB_NAME || 'futures_trade',
  charset: 'utf8mb4'
};

/**
 * 创建 Sequelize 实例
 * 根据配置创建 Sequelize 数据库连接实例
 * @param {Object} config - 数据库配置对象
 * @returns {Sequelize} Sequelize 实例
 */
const createSequelizeInstance = (config) => {
  const options = {
    dialect: 'mysql',      // 数据库类型：MySQL
    logging: false,        // 禁用 SQL 日志输出，避免阻塞事件循环
    pool: {                // 连接池配置
      max: 5,              // 最大连接数
      min: 0,              // 最小连接数
      acquire: 30000,      // 获取连接超时时间（毫秒）
      idle: 10000          // 连接空闲超时时间（毫秒）
    },
    host: config.host,     // 数据库主机
    port: config.port,     // 数据库端口
    charset: config.charset // 字符集
  };

  // 创建并返回 Sequelize 实例
  return new Sequelize(
    config.database,
    config.user,
    config.password,
    options
  );
};

// 创建应用数据库 Sequelize 实例
const appSequelize = createSequelizeInstance(appDbConfig);
// 创建业务数据库 Sequelize 实例
const businessSequelize = createSequelizeInstance(businessDbConfig);

// 导出数据库实例
module.exports = {
  app: appSequelize,           // 应用数据库实例
  business: businessSequelize, // 业务数据库实例
  default: appSequelize        // 默认数据库实例（应用数据库）
};