const { DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;

/**
 * Environment 模型 - 环境配置
 * 用于存储和管理不同环境的配置信息（如开发环境、测试环境、生产环境）
 * 包含 baseUrl、请求头等配置
 */
const Environment = sequelize.define('Environment', {
  // 环境配置 ID，主键，自增
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // 环境名称（如：dev、test、prod）
  name: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  // 基础 URL
  baseUrl: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  // WebSocket URL
  wsUrl: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  // 交易所信息 URL
  exchangeInfoUrl: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  // 请求头，JSON 格式字符串
  headers: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // 创建时间
  createdAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  // 更新时间
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'environments',  // 数据库表名
  timestamps: true            // 启用时间戳
});

module.exports = Environment;
