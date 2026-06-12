const { DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;

/**
 * Api 模型 - API 接口
 * 用于存储和管理接口信息，包括接口 URL、方法、请求头、请求体等
 */
const Api = sequelize.define('Api', {
  // API ID，主键，自增
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // API 名称
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  // API 请求 URL
  url: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  // HTTP 请求方法：GET, POST, PUT, DELETE, PATCH
  method: {
    type: DataTypes.ENUM('GET', 'POST', 'PUT', 'DELETE', 'PATCH'),
    allowNull: false
  },
  // 请求头，JSON 格式字符串
  headers: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // 请求体，JSON 格式字符串
  requestBody: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // 预期响应，JSON 格式字符串
  expectedResponse: {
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
  tableName: 'apis',         // 数据库表名
  timestamps: true           // 启用时间戳
});

module.exports = Api;
