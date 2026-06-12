const { DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;

/**
 * TestPlan 模型 - 测试计划
 * 用于存储和管理测试计划，一个测试计划可以关联多个测试任务
 * 测试计划用于定时执行关联的测试任务并生成测试报告
 */
const TestPlan = sequelize.define('TestPlan', {
  // 测试计划 ID，主键，自增
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // 测试计划名称
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  // 测试计划描述
  description: {
    type: DataTypes.TEXT
  },
  // 关联的测试任务 ID 列表，JSON 数组格式字符串
  // 用于指定该测试计划包含哪些测试任务
  testTaskIds: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // Cron 表达式，用于定时执行
  cronExpression: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  // 状态：active-启用，inactive-禁用
  status: {
    type: DataTypes.STRING(20),
    allowNull: true,
    defaultValue: 'active'
  },
  // 关联的环境配置 ID
  environmentId: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  // 关联的签名配置 ID
  signerConfigId: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  // 关联的 Lark 消息配置 ID
  larkConfigId: {
    type: DataTypes.INTEGER,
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
  tableName: 'test_plans',    // 数据库表名
  timestamps: true,           // 启用时间戳
  // 忽略数据库中没有的字段
  omitNull: false
});

module.exports = TestPlan;