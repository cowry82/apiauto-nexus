const { ApiInterface, TestCase, Api } = require('../models');
const sequelize = require('../config/database').app;

/**
 * 创建 API 接口
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.createApiInterface = async (req, res) => {
  try {
    const { method, path, summary, tags, requestSchema, responseSchema, category } = req.body;
    
    // 验证必填字段
    if (!method || !path) {
      return res.status(400).json({ message: '请求方法和接口路径为必填项' });
    }
    
    // 创建 API 接口
    const apiInterface = await ApiInterface.create({
      method: method.toUpperCase(),
      path,
      summary: summary || null,
      tags: tags || null,
      category: category || null,
      requestSchema: requestSchema || null,
      responseSchema: responseSchema || null,
      status: 'pending' // 默认状态为待添加用例
    });
    
    res.status(201).json(apiInterface.toJSON());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 同步 API 接口的用例状态
 * @param {Array} apiInterfaces - API 接口数组
 * @returns {Promise<Array>} 同步后的接口数组
 */
async function syncApiStatus(apiInterfaces) {
  const updates = [];
  
  for (const api of apiInterfaces) {
    const testCaseCount = await TestCase.count({
      where: { apiId: api.id }
    });
    
    const expectedStatus = testCaseCount > 0 ? 'done' : 'pending';
    
    if (api.status !== expectedStatus) {
      updates.push(
        ApiInterface.update({ status: expectedStatus }, {
          where: { id: api.id }
        })
      );
      api.status = expectedStatus;
    }
  }
  
  if (updates.length > 0) {
    await Promise.all(updates);
    console.log(`[ApiInterfaceController] 同步了 ${updates.length} 个接口的用例状态`);
  }
  
  return apiInterfaces;
}

/**
 * 获取所有 API 接口（支持分页、搜索和筛选）
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getAllApiInterfaces = async (req, res) => {
  try {
    const { path, method, status, category, tags, page = 1, pageSize = 20 } = req.query;
    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);
    
    // 构建查询条件
    const where = {};
    if (path) {
      where.path = { [require('sequelize').Op.like]: `%${path}%` };
    }
    if (method) {
      where.method = method.toUpperCase();
    }
    if (status) {
      where.status = status;
    }
    if (category) {
      where.category = category;
    }
    if (tags) {
      where.tags = tags;
    }
    
    // 分页查询
    const { count, rows } = await ApiInterface.findAndCountAll({
      where,
      limit,
      offset,
      order: [['id', 'DESC']]
    });
    
    // 解析 JSON 字段
    const apiInterfaces = rows.map(api => {
      const data = api.toJSON();
      // JSON 字段不需要解析，Sequelize 会自动处理
      return data;
    });
    
    // 同步接口状态（仅当没有状态过滤时）
    if (!status) {
      await syncApiStatus(apiInterfaces);
    }
    
    res.status(200).json({
      list: apiInterfaces,
      total: count,
      page: parseInt(page),
      pageSize: limit
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取统计信息
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getStatistics = async (req, res) => {
  try {
    const [totalResult] = await sequelize.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) as done
      FROM api_interfaces
    `);
    
    res.status(200).json({
      total: parseInt(totalResult.total) || 0,
      pending: parseInt(totalResult.pending) || 0,
      done: parseInt(totalResult.done) || 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取单个 API 接口
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getApiInterface = async (req, res) => {
  try {
    const apiInterface = await ApiInterface.findByPk(req.params.id);
    if (!apiInterface) {
      return res.status(404).json({ message: 'API interface not found' });
    }
    
    const data = apiInterface.toJSON();
    // JSON 字段不需要解析，Sequelize 会自动处理
    
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 更新 API 接口信息
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.updateApiInterface = async (req, res) => {
  try {
    const apiInterface = await ApiInterface.findByPk(req.params.id);
    if (!apiInterface) {
      return res.status(404).json({ message: 'API interface not found' });
    }
    
    // 允许更新的字段
    const allowedFields = ['status', 'requestSchema', 'responseSchema', 'category', 'tags', 'summary', 'path', 'method'];
    const updateData = {};
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });
    
    await apiInterface.update(updateData);
    res.status(200).json(apiInterface.toJSON());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 删除 API 接口
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.deleteApiInterface = async (req, res) => {
  try {
    const apiInterface = await ApiInterface.findByPk(req.params.id);
    if (!apiInterface) {
      return res.status(404).json({ message: 'API interface not found' });
    }
    
    await apiInterface.destroy();
    res.status(200).json({ message: 'API interface deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 批量导入 API 接口
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.batchImportApiInterfaces = async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { apiList } = req.body;
    
    if (!apiList || !Array.isArray(apiList)) {
      return res.status(400).json({ error: 'apiList is required and must be an array' });
    }
    
    const createdApis = [];
    
    for (const apiData of apiList) {
      if (!apiData.path || !apiData.method) {
        return res.status(400).json({ error: 'path and method are required for each API' });
      }
      
      // 检查是否已存在
      const existing = await ApiInterface.findOne({
        where: {
          path: apiData.path,
          method: apiData.method
        }
      });
      
      if (existing) {
        // 更新现有记录
        await existing.update(apiData, { transaction });
        createdApis.push(existing);
      } else {
        // 创建新记录
        const api = await ApiInterface.create(apiData, { transaction });
        createdApis.push(api);
      }
    }
    
    await transaction.commit();
    
    res.status(200).json({
      message: `Successfully imported ${createdApis.length} API interfaces`,
      count: createdApis.length,
      data: createdApis
    });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ error: error.message });
  }
};

/**
 * 从 Swagger/OpenAPI URL 导入
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.importFromSwaggerUrl = async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { url } = req.body;
    
    if (!url) {
      return res.status(400).json({ error: 'url is required' });
    }
    
    // 使用 fetch 或 axios 获取 Swagger 文档
    const response = await fetch(url);
    const swaggerDoc = await response.json();
    
    if (!swaggerDoc.paths) {
      return res.status(400).json({ error: 'Invalid Swagger/OpenAPI document' });
    }
    
    const paths = swaggerDoc.paths;
    const apiList = [];
    
    // 解析所有路径
    for (const [path, pathItem] of Object.entries(paths)) {
      for (const method of ['get', 'post', 'put', 'delete', 'patch']) {
        if (pathItem[method]) {
          const operation = pathItem[method];
          
          let requestSchema = '';
          if (operation.requestBody) {
            const content = operation.requestBody.content || {};
            const jsonContent = content['application/json'] || content['*/*'];
            if (jsonContent && jsonContent.schema) {
              requestSchema = JSON.stringify(jsonContent.schema);
            }
          }
          
          let responseSchema = '';
          if (operation.responses && operation.responses['200']) {
            const response200 = operation.responses['200'];
            const content = response200.content || {};
            const jsonContent = content['application/json'] || content['*/*'];
            if (jsonContent && jsonContent.schema) {
              responseSchema = JSON.stringify(jsonContent.schema);
            }
          }
          
          apiList.push({
            path,
            method: method.toUpperCase(),
            summary: operation.summary || operation.description || '',
            tags: operation.tags ? operation.tags.join(',') : '',
            requestSchema,
            responseSchema,
            status: 'pending'
          });
        }
      }
    }
    
    // 批量导入
    const createdApis = [];
    for (const apiData of apiList) {
      const existing = await ApiInterface.findOne({
        where: {
          path: apiData.path,
          method: apiData.method
        }
      });
      
      if (existing) {
        await existing.update(apiData, { transaction });
        createdApis.push(existing);
      } else {
        const api = await ApiInterface.create(apiData, { transaction });
        createdApis.push(api);
      }
    }
    
    await transaction.commit();
    
    res.status(200).json({
      message: `Successfully imported ${createdApis.length} API interfaces from Swagger`,
      count: createdApis.length,
      data: createdApis
    });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ error: error.message });
  }
};

/**
 * 将 API 接口转换为测试用例
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.convertToTestCase = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, expectedResult, requestParams, assertions, showDbAssertion, dbAssertion } = req.body;
    
    const apiInterface = await ApiInterface.findByPk(id);
    if (!apiInterface) {
      return res.status(404).json({ message: 'API interface not found' });
    }
    
    const testCase = await ApiInterface.convertToTestCase(id, { 
      name, 
      expectedResult,
      requestParams,
      assertions,
      showDbAssertion,
      dbAssertion
    });
    
    res.status(201).json({
      message: 'Test case created successfully',
      data: testCase
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 批量转换为测试用例
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.batchConvertToTestCase = async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { apiInterfaceIds } = req.body;
    
    if (!apiInterfaceIds || !Array.isArray(apiInterfaceIds)) {
      return res.status(400).json({ error: 'apiInterfaceIds is required and must be an array' });
    }
    
    const testCases = [];
    
    for (const id of apiInterfaceIds) {
      try {
        const testCase = await ApiInterface.convertToTestCase(id, { transaction });
        testCases.push(testCase);
      } catch (error) {
        console.error(`Failed to convert API interface ${id}:`, error);
      }
    }
    
    await transaction.commit();
    
    res.status(200).json({
      message: `Successfully created ${testCases.length} test cases`,
      count: testCases.length,
      data: testCases
    });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取接口统计信息
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getStatistics = async (req, res) => {
  try {
    const { category } = req.query;
    let total, pending, done;

    if (category) {
      total = await ApiInterface.count({ where: { category } });
      pending = await ApiInterface.count({ where: { category, status: 'pending' } });
      done = await ApiInterface.count({ where: { category, status: 'done' } });
    } else {
      total = await ApiInterface.count();
      pending = await ApiInterface.count({ where: { status: 'pending' } });
      done = await ApiInterface.count({ where: { status: 'done' } });
    }

    // 按标签统计
    const tagStats = await sequelize.query(`
      SELECT tags, COUNT(*) as count 
      FROM api_interfaces 
      WHERE tags IS NOT NULL AND tags != '' 
      GROUP BY tags
    `, { type: sequelize.QueryTypes.SELECT });
    
    res.status(200).json({
      total,
      pending,
      done,
      tagStats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
