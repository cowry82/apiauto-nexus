const { DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;
const businessSequelize = require('../config/database').business;

/**
 * TestCase 模型 - 测试用例
 * 用于存储和管理接口自动化测试的测试用例
 * 支持业务数据库断言功能，可以查询业务数据库验证接口响应结果
 */
const TestCase = sequelize.define('TestCase', {
  // 测试用例 ID，主键，自增
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // 关联的 API ID，外键
  apiId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // 测试用例名称
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  // HTTP 请求方法：GET, POST, PUT, DELETE, PATCH（可选，不填则使用关联 API 的 method）
  method: {
    type: DataTypes.ENUM('GET', 'POST', 'PUT', 'DELETE', 'PATCH'),
    allowNull: true,
    comment: 'HTTP 请求方法：GET, POST, PUT, DELETE, PATCH'
  },
  // 请求参数，JSON 格式
  requestParams: {
    type: DataTypes.JSON,
    allowNull: true
  },
  // 预期结果，JSON 格式
  expectedResult: {
    type: DataTypes.JSON,
    allowNull: true
  },
  // 断言类型：equals-等于，contains-包含，not_equals-不等于，not_empty-不为空
  assertionType: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '断言类型：equals-等于，contains-包含，not_equals-不等于，not_empty-不为空'
  },
  // 业务数据库查询字段
  assertionField: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '业务数据库查询字段'
  },
  // 业务数据库表名
  assertionTable: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: '业务数据库表名'
  },
  // 业务数据库查询条件（JSON 格式）
  assertionCondition: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: '业务数据库查询条件（JSON 格式）'
  },
  // 是否启用联动
  enableChain: {
    type: DataTypes.TINYINT(1),
    defaultValue: 0,
    comment: '是否启用联动：0-否，1-是',
    field: 'enable_chain'
  },
  // 前置测试用例 ID（联动时从中提取数据）
  sourceTestCaseId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '前置测试用例 ID（联动时从中提取数据）',
    field: 'source_test_case_id'
  },
  // 字段映射配置（JSON 格式）
  fieldMappings: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: '字段映射配置',
    field: 'field_mappings'
  },
  // 所属分类：spot-现货，futures-合约
  category: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: '所属分类：spot-现货，futures-合约'
  },
  // 标签
  tags: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: '标签'
  },
  // 测试状态：pass-通过，fail-失败，pending-待执行
  status: {
    type: DataTypes.ENUM('pass', 'fail', 'pending'),
    defaultValue: 'pending'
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
  tableName: 'test_cases',
  timestamps: true
});

module.exports = TestCase;

/**
 * 查询业务数据库
 * 根据测试用例配置的断言信息，查询业务数据库获取期望值
 * @param {Object} testCase - 测试用例对象
 * @returns {Promise<any>} 查询结果，失败返回 null
 */
TestCase.queryBusinessDatabase = async function(testCase) {
  // 检查是否配置了断言表名和条件
  if (!testCase.assertionTable || !testCase.assertionCondition) {
    return null;
  }

  try {
    // 解析断言条件，支持字符串和对象两种格式
    const condition = typeof testCase.assertionCondition === 'string' 
      ? JSON.parse(testCase.assertionCondition) 
      : testCase.assertionCondition;

    // 构建 SQL 查询语句
    let query = `SELECT ${testCase.assertionField} FROM ${testCase.assertionTable}`;
    const replacements = [];

    // 如果有查询条件，添加 WHERE 子句
    if (condition && typeof condition === 'object') {
      const conditions = [];
      for (const key in condition) {
        conditions.push(`${key} = ?`);
        replacements.push(condition[key]);
      }
      if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(' AND ')}`;
      }
    }

    // 执行查询
    const [results] = await businessSequelize.query(query, {
      replacements: replacements,
      type: sequelize.QueryTypes.SELECT
    });

    // 返回查询结果
    return results && results.length > 0 ? results[0][testCase.assertionField] : null;
  } catch (error) {
    console.error('业务数据库查询失败:', error.message);
    return null;
  }
};

/**
 * 验证断言
 * 根据测试用例配置的断言类型和字段，验证实际值是否符合预期
 * @param {Object} testCase - 测试用例对象
 * @param {any} actualValue - 实际值
 * @returns {Promise<Object>} 断言结果 {valid: boolean, message: string}
 */
TestCase.validateAssertion = async function(testCase, actualValue) {
  // 如果没有配置断言，直接返回通过
  if (!testCase.assertionType || !testCase.assertionField) {
    return { valid: true, message: '无需断言' };
  }

  // 查询业务数据库获取期望值
  const businessValue = await TestCase.queryBusinessDatabase(testCase);
  if (businessValue === null) {
    return { valid: false, message: '业务数据库查询失败或无数据' };
  }

  // 根据断言类型进行验证
  switch (testCase.assertionType) {
    case 'equals':
      // 等于断言：实际值必须完全等于期望值
      const equalsValid = String(actualValue) === String(businessValue);
      return {
        valid: equalsValid,
        message: equalsValid ? '断言通过' : `断言失败：期望值 "${businessValue}"，实际值 "${actualValue}"`
      };
    case 'contains':
      // 包含断言：实际值必须包含期望值
      const containsValid = String(actualValue).includes(String(businessValue));
      return {
        valid: containsValid,
        message: containsValid ? '断言通过' : `断言失败：实际值 "${actualValue}" 不包含 "${businessValue}"`
      };
    default:
      // 不支持的断言类型
      return { valid: false, message: `不支持的断言类型：${testCase.assertionType}` };
  }
};

module.exports = TestCase;