const { DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;

/**
 * ApiInterface 模型 - API 接口文档
 * 用于存储和管理从 Swagger/OpenAPI 导入的接口文档
 * 支持前端页面展示接口信息，方便手工添加测试用例
 */
const ApiInterface = sequelize.define('ApiInterface', {
  // API 接口 ID，主键，自增
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // 接口路径
  path: {
    type: DataTypes.STRING(500),
    allowNull: false,
    comment: '接口路径'
  },
  // HTTP 请求方法
  method: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: 'HTTP 方法：GET, POST, PUT, DELETE, PATCH'
  },
  // 接口描述
  summary: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '接口描述'
  },
  // 分类：spot-现货，futures-合约
  category: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: '分类：spot-现货，futures-合约'
  },
  // 标签
  tags: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: '标签'
  },
  // 请求体 JSON Schema
  requestSchema: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: '请求体 JSON Schema',
    field: 'request_schema'
  },
  // 响应体 JSON Schema
  responseSchema: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: '响应体 JSON Schema',
    field: 'response_schema'
  },
  // 状态：pending-待添加用例，done-已添加用例
  status: {
    type: DataTypes.STRING(20),
    defaultValue: 'pending',
    comment: '状态：pending-待添加用例，done-已添加用例'
  },
  // 创建时间
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'created_at'
  },
  // 更新时间
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'updated_at'
  }
}, {
  tableName: 'api_interfaces',
  timestamps: true,
  indexes: [
    { fields: ['path'] },
    { fields: ['tags'] },
    { fields: ['status'] }
  ]
});

/**
 * 将 API 接口转换为测试用例
 * @param {number} apiInterfaceId - API 接口 ID
 * @param {Object} testCaseData - 测试用例数据（可选）
 * @returns {Promise<Object>} 创建的测试用例
 */
ApiInterface.convertToTestCase = async function(apiInterfaceId, testCaseData = {}) {
  const apiInterface = await this.findByPk(apiInterfaceId);
  if (!apiInterface) {
    throw new Error('API interface not found');
  }

  const TestCase = require('./TestCase');
  const Api = require('./Api');

  // 首先创建或获取关联的 API 记录
  let api = await Api.findOne({
    where: {
      url: apiInterface.path,
      method: apiInterface.method
    }
  });

  if (!api) {
    api = await Api.create({
      name: apiInterface.summary || apiInterface.path,
      url: apiInterface.path,
      method: apiInterface.method,
      description: apiInterface.summary || '',
      requestBody: apiInterface.requestSchema ? JSON.stringify(apiInterface.requestSchema) : null,
      expectedResponse: apiInterface.responseSchema ? JSON.stringify(apiInterface.responseSchema) : null
    });
  }

  // 创建测试用例
  const testCase = await TestCase.create({
    apiId: api.id,
    name: testCaseData.name || `${apiInterface.method} ${apiInterface.path} - Test Case`,
    method: apiInterface.method,
    requestParams: testCaseData.requestParams !== undefined ? testCaseData.requestParams : (apiInterface.requestExample || apiInterface.requestSchema || null),
    expectedResult: testCaseData.expectedResult || null,
    category: apiInterface.category || null,
    tags: apiInterface.tags || null,
    status: 'pending'
  });

  // 处理断言配置
  if (testCaseData.assertions && Array.isArray(testCaseData.assertions)) {
    // 检查是否有数据库断言
    const hasDbAssertion = testCaseData.assertions.some(a => a.type === 'db_assertion');
    
    if (hasDbAssertion && testCaseData.dbAssertion) {
      // 更新数据库断言配置
      await testCase.update({
        assertionType: 'equals', // 默认值
        assertionField: testCaseData.dbAssertion.assertionField || '',
        assertionTable: testCaseData.dbAssertion.assertionTable || '',
        assertionCondition: testCaseData.dbAssertion.assertionCondition || null
      });
    }
  }

  // 更新 API 接口状态为已添加用例
  await apiInterface.update({ status: 'done' });

  return testCase;
};

/**
 * 批量导入 API 接口
 * @param {Array} apiList - API 接口列表
 * @returns {Promise<Array>} 创建的 API 接口列表
 */
ApiInterface.batchImport = async function(apiList) {
  const transactions = await sequelize.transaction();
  
  try {
    const createdApis = [];
    
    for (const apiData of apiList) {
      const api = await this.create(apiData, { transaction: transactions });
      createdApis.push(api);
    }
    
    await transactions.commit();
    return createdApis;
  } catch (error) {
    await transactions.rollback();
    throw error;
  }
};

module.exports = ApiInterface;
