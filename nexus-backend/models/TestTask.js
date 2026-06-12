const { DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;

/**
 * TestTask 模型 - 测试任务
 * 用于存储和管理测试任务，一个测试任务包含多个测试用例
 * 测试任务是独立的实体，可以被多个测试计划关联
 */
const TestTask = sequelize.define('TestTask', {
  // 测试任务 ID，主键，自增
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // 测试任务名称
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  // 测试任务描述
  description: {
    type: DataTypes.TEXT
  },
  // 关联的测试用例 ID 列表，JSON 数组格式字符串
  // 可选字段，创建时可以为空，后期可以关联
  testCaseIds: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: '[]'
  },
  // 创建时间
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  // 更新时间
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'test_tasks',    // 数据库表名
  timestamps: true            // 启用时间戳
});

module.exports = TestTask;
