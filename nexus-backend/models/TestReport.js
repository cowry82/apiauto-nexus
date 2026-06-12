const { DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;

/**
 * TestReport 模型 - 测试报告
 * 用于存储测试执行结果和报告信息
 * 一个测试报告属于一个测试计划，包含测试统计信息和详细结果
 */
const TestReport = sequelize.define('TestReport', {
  // 测试报告 ID，主键，自增
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // 关联的测试计划 ID，外键
  testPlanId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // 关联的环境 ID，外键
  environmentId: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  // 测试开始时间
  startTime: {
    type: DataTypes.DATE,
    allowNull: false
  },
  // 测试结束时间
  endTime: {
    type: DataTypes.DATE,
    allowNull: false
  },
  // 总测试数
  totalTests: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // 通过的测试数
  passedTests: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // 失败的测试数
  failedTests: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // 测试详情，JSON 格式字符串
  details: {
    type: DataTypes.TEXT('long'),
    allowNull: true
  },
  // 创建时间
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'test_reports',  // 数据库表名
  timestamps: true            // 启用时间戳
});

// 关联关系
TestReport.belongsTo(require('./TestPlan'), {
  foreignKey: 'testPlanId',
  as: 'TestPlan'
});

TestReport.belongsTo(require('./Environment'), {
  foreignKey: 'environmentId',
  as: 'Environment'
});

module.exports = TestReport;