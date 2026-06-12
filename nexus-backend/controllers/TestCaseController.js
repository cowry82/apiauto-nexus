const { TestCase, Environment, SignerConfig } = require('../models');
const APIClient = require('../services/APIClient');
const { businessLogger, databaseLogger } = require('../utils/logger');

/**
 * 从对象中提取 JSONPath 值
 * @param {Object} obj - 源对象
 * @param {string} path - JSONPath 路径
 * @returns {any} 提取的值
 */
function extractJsonValue(obj, path) {
  if (!obj || !path) return null;
  
  // 清理路径，移除多余的空格
  const cleanPath = path.replace(/\s+/g, '');
  
  // 使用正则表达式分割路径，支持数组索引
  const keys = cleanPath.match(/([^.[]+)|(\[\d+\])/g);
  
  if (!keys) {
    return obj[path];
  }
  
  let current = obj;
  
  for (const key of keys) {
    if (current === null || current === undefined) {
      return null;
    }
    
    // 处理数组索引，如 [0], [1]
    if (key.startsWith('[') && key.endsWith(']')) {
      const index = parseInt(key.slice(1, -1), 10);
      if (Array.isArray(current) && index >= 0 && index < current.length) {
        current = current[index];
      } else {
        return null;
      }
    } else {
      // 处理普通字段
      current = current[key];
    }
  }
  
  return current;
}

/**
 * 替换请求参数中的变量
 * @param {Object|Array} requestParams - 请求参数
 * @param {Object} variables - 变量映射表
 * @returns {Object|Array} 替换后的请求参数
 */
/**
 * 评估数学表达式字符串
 * 例如 "76308.8*0.95" -> 72493.36
 * @param {string} str - 要评估的字符串
 * @returns {number|string} 评估后的数值，如果不是表达式则返回原字符串
 */
function evaluateMathExpression(str) {
  if (typeof str !== 'string') return str;
  // 检查是否是数学表达式：只包含数字、运算符、小数点、括号、空格
  // 并且至少包含一个运算符
  if (/^[\d+\-*/.()\s]+$/.test(str) && /[+\-*/]/.test(str)) {
    try {
      const result = new Function(`return (${str})`)();
      if (typeof result === 'number' && !isNaN(result)) {
        return Math.round(result * 100) / 100; // 保留两位小数
      }
    } catch (e) {
      // 评估失败，返回原字符串
    }
  }
  return str;
}

function replaceVariablesInParams(requestParams, variables) {
  if (!requestParams || typeof requestParams !== 'object') {
    return requestParams;
  }

  // 处理数组
  if (Array.isArray(requestParams)) {
    return requestParams.map(item => {
      // 如果数组元素是字符串，直接进行变量替换
      if (typeof item === 'string') {
        return replaceVariablesInString(item, variables);
      }
      return replaceVariablesInParams(item, variables);
    });
  }

  // 处理对象
  const result = {};

  for (const [key, value] of Object.entries(requestParams)) {
    if (typeof value === 'string') {
      result[key] = replaceVariablesInString(value, variables);
    } else if (typeof value === 'object' && value !== null) {
      // 递归处理嵌套对象或数组
      result[key] = replaceVariablesInParams(value, variables);
    } else {
      result[key] = value;
    }
  }

  return result;
}

/**
 * 替换字符串中的变量
 */
function replaceVariablesInString(value, variables) {
  // 检查是否是纯变量格式：{{variableName}}
  const pureVariableMatch = value.match(/^\{\{(\w+)\}\}$/);
  if (pureVariableMatch) {
    const varName = pureVariableMatch[1];
    if (variables.hasOwnProperty(varName)) {
      return variables[varName];
    }
  }

  // 处理字符串中的变量替换
  let replaced = value.replace(/\{\{(\w+)\}\}/g, (match, varName) => {
    return variables.hasOwnProperty(varName) ? variables[varName] : match;
  });

  // 如果替换后的字符串是数学表达式，进行求值
  return evaluateMathExpression(replaced);
}

/**
 * 执行前置测试用例并获取变量
 * @param {number} sourceTestCaseId - 前置测试用例ID
 * @param {Array} fieldMappings - 字段映射配置
 * @param {Object} environment - 环境配置
 * @param {Object} signerConfig - 签名配置
 * @returns {Object} 变量映射表
 */
async function executeSourceTestCase(sourceTestCaseId, fieldMappings, environment, signerConfig) {
  const variables = {};
  
  if (!sourceTestCaseId || !fieldMappings || fieldMappings.length === 0) {
    return variables;
  }
  
  try {
    businessLogger.info('[字段映射] 开始执行前置测试用例', {
      sourceTestCaseId,
      fieldMappingsCount: fieldMappings.length
    });
    
    // 获取前置测试用例
    const sourceTestCase = await TestCase.findByPk(sourceTestCaseId, {
      include: [{
        model: require('../models').ApiInterface,
        attributes: ['id', 'path', 'method']
      }]
    });
    
    if (!sourceTestCase) {
      businessLogger.warn('[字段映射] 前置测试用例不存在', { sourceTestCaseId });
      return variables;
    }
    
    // 创建 API 客户端
    const apiClient = new APIClient(
      signerConfig?.apiKey,
      signerConfig?.apiSecret,
      environment.baseUrl
    );
    
    // 获取请求参数
    let requestParams = typeof sourceTestCase.requestParams === 'string' 
      ? JSON.parse(sourceTestCase.requestParams) 
      : (sourceTestCase.requestParams || {});
    
    // 执行前置测试用例
    const method = sourceTestCase.method || sourceTestCase.ApiInterface?.method || 'POST';
    const uri = sourceTestCase.ApiInterface?.path || '';
    
    // 移除价格计算内部字段，不发送给 API
    if (requestParams) {
      delete requestParams._priceCalc;
      delete requestParams._symbol;
      delete requestParams._side;
      delete requestParams._priceSymbol;
      delete requestParams._priceSide;
      delete requestParams.enablePriceCalc;
    }
    
    businessLogger.debug('[字段映射] 执行前置请求', {
      method,
      uri,
      baseUrl: environment.baseUrl
    });
    
    const response = await apiClient.request(
      method,
      uri,
      requestParams,
      null,
      signerConfig?.type || 'frontend'
    );
    
    const responseData = response.data;
    
    businessLogger.info('[字段映射] 前置测试用例执行成功', {
      sourceTestCaseId,
      responseStatus: response.status
    });
    
    // 单独打印完整的响应数据，方便查看
    businessLogger.info('[字段映射] 前置测试用例响应数据', {
      sourceTestCaseId,
      responseData: typeof responseData === 'object' ? JSON.stringify(responseData) : String(responseData)
    });
    
    // 根据 fieldMappings 从响应数据中提取变量
    for (const mapping of fieldMappings) {
      const { sourceField, targetParam } = mapping;
      if (sourceField && targetParam) {
        const value = extractJsonValue(responseData, sourceField);
        variables[targetParam] = value;
        businessLogger.debug('[字段映射] 提取变量', {
          sourceField,
          targetParam,
          value: typeof value === 'object' ? JSON.stringify(value) : value
        });
      }
    }
    
    businessLogger.info('[字段映射] 变量提取完成', {
      variablesCount: Object.keys(variables).length,
      variables: Object.keys(variables)
    });
    
  } catch (error) {
    businessLogger.error('[字段映射] 执行前置测试用例失败', {
      sourceTestCaseId,
      error: error.message
    });
  }
  
  return variables;
}

/**
 * 调试测试用例 - 发送真实请求
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.debugTestCase = async (req, res) => {
  try {
    const { apiId, method, uri, requestParams, environmentId, signerConfigId, enableChain, sourceTestCaseId, fieldMappings, enablePriceCalc, symbol, side } = req.body;
    
    if (!environmentId) {
      return res.status(400).json({ message: '请选择测试环境' });
    }
    
    // 获取环境配置
    const environment = await Environment.findByPk(environmentId);
    if (!environment) {
      return res.status(404).json({ message: '测试环境不存在' });
    }
    
    // 获取签名配置
    let apiKey = null;
    let apiSecret = null;
    let signType = 'frontend'; // 默认使用 frontend 签名方式
    let signerConfig = null;
    
    if (signerConfigId) {
      signerConfig = await SignerConfig.findByPk(signerConfigId);
      if (signerConfig) {
        apiKey = signerConfig.apiKey;
        apiSecret = signerConfig.apiSecret;
        // 使用签名配置中的 type 字段作为签名类型
        signType = signerConfig.type || 'frontend';
      }
    }
    
    const env = environment;
    const apiClient = new APIClient(
      apiKey,
      apiSecret,
      env.baseUrl
    );
    
    // 处理字段映射（接口联动）
    let processedRequestParams = requestParams || {};
    let variables = {};
    if (enableChain && sourceTestCaseId && fieldMappings && fieldMappings.length > 0) {
      businessLogger.info('[调试] 启用了接口联动，开始执行前置测试用例', {
        sourceTestCaseId,
        fieldMappingsCount: fieldMappings.length
      });
      
      // 执行前置测试用例并获取变量
      variables = await executeSourceTestCase(
        sourceTestCaseId,
        fieldMappings,
        environment,
        signerConfig
      );
    }
    
    // 处理价格计算：计算价格后合并到变量中，统一替换 {{price}}
    if (enablePriceCalc && symbol && side) {
      try {
        businessLogger.info('[调试] 开始计算价格', { symbol, side });
        const calculatedPrice = await apiClient.priceManager.calculateOrderPrice(symbol, side);
        if (calculatedPrice !== null) {
          variables.price = calculatedPrice;
          businessLogger.info('[调试] 价格计算成功', { symbol, side, price: calculatedPrice });
        } else {
          businessLogger.warn('[调试] 价格计算失败', { symbol, side });
        }
      } catch (error) {
        businessLogger.error('[调试] 价格计算异常', { error: error.message });
      }
    }
    
    // 统一替换变量（同时处理字段映射变量和 {{price}}）
    if (Object.keys(variables).length > 0) {
      processedRequestParams = replaceVariablesInParams(requestParams || {}, variables);
      businessLogger.info('[调试] 变量替换完成', {
        originalParams: requestParams,
        processedParams: processedRequestParams,
        variables
      });
    }
    
    // 移除价格计算内部字段，不发送给 API（兼容新旧字段名）
    if (processedRequestParams) {
      delete processedRequestParams._priceCalc;
      delete processedRequestParams._symbol;
      delete processedRequestParams._side;
      delete processedRequestParams._priceSymbol;
      delete processedRequestParams._priceSide;
      delete processedRequestParams.enablePriceCalc;
    }
    
    // 发送 API 请求
    const startTime = Date.now();
    let apiResponse = null;
    let errorMessage = null;
    
    try {
      businessLogger.info('[调试] 开始发送请求', {
        method,
        uri,
        baseUrl: env.baseUrl,
        fullUrl: `${env.baseUrl}${uri}`,
        signType,
        hasApiKey: !!apiKey,
        hasApiSecret: !!apiSecret,
        requestParamsSize: JSON.stringify(processedRequestParams).length
      });
      
      businessLogger.debug('[调试] 请求详细参数', {
        method,
        uri,
        baseUrl: env.baseUrl,
        signType,
        apiKey: apiKey ? apiKey.substring(0, 8) + '***' : null,
        requestParams: processedRequestParams
      });
      
      const response = await apiClient.request(
        method,
        uri,
        processedRequestParams,
        null,
        signType  // 使用配置的签名类型
      );
      apiResponse = response.data;
      
      businessLogger.info('[调试] 请求成功', {
        method,
        uri,
        responseTime: Date.now() - startTime,
        responseDataSize: JSON.stringify(apiResponse).length
      });
    } catch (error) {
      errorMessage = error.message;
      apiResponse = error.response?.data || { error: error.message };
      businessLogger.error('[调试] 请求失败', {
        method,
        uri,
        error: error.message,
        responseData: apiResponse
      });
    }
    
    const responseTime = Date.now() - startTime;
    
    businessLogger.info(`[调试] ${method} ${env.baseUrl}${uri} - ${responseTime}ms`);
    
    res.status(200).json({
      status: errorMessage ? 500 : 200,
      time: responseTime,
      data: apiResponse,
      error: errorMessage
    });
  } catch (error) {
    businessLogger.error(`[调试] 调试失败：${error.message}`);
    businessLogger.error(`[调试] 错误堆栈：${error.stack}`);
    res.status(500).json({ message: error.message });
  }
};

/**
 * 验证预期结果格式
 * @param {string|object} expectedResult - 预期结果
 * @returns {Object} 验证结果 {valid: boolean, errors: array}
 */
function validateExpectedResult(expectedResult) {
  if (!expectedResult) return { valid: true, errors: [] };
  let result = expectedResult;
  if (typeof expectedResult === 'string') {
    try { result = JSON.parse(expectedResult); } 
    catch (e) { return { valid: false, errors: ['expectedResult must be valid JSON'] }; }
  }
  const errors = [];
  if (result.assertions && Array.isArray(result.assertions)) {
    result.assertions.forEach((assertion, index) => {
      if (!assertion.type) errors.push(`Assertion[${index}]: type is required`);
      if (!['statusCode', 'message', 'jsonPath', 'db_assertion'].includes(assertion.type)) {
        errors.push(`Assertion[${index}]: type must be statusCode, message, jsonPath, or db_assertion`);
      }
      if (!assertion.operator) errors.push(`Assertion[${index}]: operator is required`);
      if (!['equals', 'contains', 'not_equals', 'not_empty'].includes(assertion.operator)) {
        errors.push(`Assertion[${index}]: operator must be equals, contains, not_equals, or not_empty`);
      }
      // not_empty 操作符不需要 value
      if (assertion.operator !== 'not_empty' && (assertion.value === undefined || assertion.value === null)) {
        errors.push(`Assertion[${index}]: value is required`);
      }
      if (assertion.type === 'jsonPath' && !assertion.path && !assertion.field) {
        errors.push(`Assertion[${index}]: path or field is required for jsonPath`);
      }
    });
    if (result.assertions.length === 0) errors.push('At least one assertion is required');
  } else if (result.assertions !== undefined) {
    errors.push('assertions must be an array');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * 标准化预期结果为字符串格式
 * @param {string|object} expectedResult - 预期结果
 * @returns {string} 标准化后的预期结果
 */
function normalizeExpectedResult(expectedResult) {
  if (!expectedResult) return expectedResult;
  if (typeof expectedResult === 'string') return expectedResult;
  
  // 处理 assertions 中的 field 字段，统一转换为 path
  if (expectedResult.assertions && Array.isArray(expectedResult.assertions)) {
    expectedResult.assertions.forEach(assertion => {
      if (assertion.type === 'jsonPath' && assertion.field && !assertion.path) {
        assertion.path = assertion.field;
      }
    });
  }
  
  return JSON.stringify(expectedResult);
}

/**
 * 解析预期结果为对象格式
 * @param {string|object} expectedResult - 预期结果
 * @returns {object|string} 解析后的预期结果
 */
function parseExpectedResult(expectedResult) {
  if (!expectedResult) return null;
  if (typeof expectedResult === 'string') {
    try { return JSON.parse(expectedResult); } catch (e) { return expectedResult; }
  }
  return expectedResult;
}

/**
 * 从 JSON 对象中提取指定路径的值
 * @param {object} obj - JSON 对象
 * @param {string} path - 点分路径，如 'data.user.id'
 * @returns {any} 提取的值
 */
function extractJsonValue(obj, path) {
  // 去除路径中的空格
  const cleanPath = path.replace(/\s+/g, '');
  
  // 使用正则表达式分割路径，支持数组索引
  const keys = cleanPath.match(/([^.[]+)|(\[\d+\])/g);
  
  if (!keys) {
    return null;
  }
  
  let value = obj;
  for (const key of keys) {
    if (value == null) {
      return null;
    }
    
    // 处理数组索引（如 [0]）
    if (key.startsWith('[') && key.endsWith(']')) {
      const index = parseInt(key.slice(1, -1));
      if (Array.isArray(value) && index >= 0 && index < value.length) {
        value = value[index];
      } else {
        return null;
      }
    } else {
      // 处理对象属性
      if (typeof value === 'object' && key in value) {
        value = value[key];
      } else {
        return null;
      }
    }
  }
  return value;
}

/**
 * 创建测试用例
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.createTestCase = async (req, res) => {
  const startTime = Date.now();
  try {
    const { 
    apiId, name, method, requestParams, status, 
    assertionType, assertionField, assertionTable, assertionCondition,
    enableChain, sourceTestCaseId, fieldMappings, expectedResult,
    enablePriceCalc, symbol, side
  } = req.body;
    
    businessLogger.info('创建测试用例', {
      apiId,
      name,
      method,
      hasAssertions: !!assertionType,
      hasChain: !!enableChain
    });
    
    if (!apiId || !name) {
      businessLogger.warn('创建测试用例失败：参数不完整', { apiId, name });
      return res.status(400).json({ error: 'apiId and name are required' });
    }
    
    const ApiInterface = require('../models').ApiInterface;
    
    // 验证 ApiInterface 是否存在
    const apiInterface = await ApiInterface.findByPk(apiId);
    if (!apiInterface) {
      businessLogger.warn('创建测试用例失败：API 接口不存在', { apiId });
      return res.status(404).json({ error: 'API interface not found' });
    }
    
    // 将价格计算参数合并到 requestParams 中保存
    let savedRequestParams = requestParams || null;
    if (enablePriceCalc && symbol) {
      if (!savedRequestParams) {
        savedRequestParams = {};
      } else if (Array.isArray(savedRequestParams)) {
        // 数组转对象，保留索引
        savedRequestParams = Object.assign({}, savedRequestParams);
      }
      savedRequestParams._priceCalc = true;
      savedRequestParams._priceSymbol = symbol;
      savedRequestParams._priceSide = side || 'BUY';
    }
    
    const testCaseData = {
      apiId, name,
      method: method || null,
      requestParams: savedRequestParams,
      expectedResult: expectedResult ? JSON.stringify(expectedResult) : null,
      status: status || 'pending',
      assertionType: assertionType || null,
      assertionField: assertionField || null,
      assertionTable: assertionTable || null,
      assertionCondition: assertionCondition || null,
      enableChain: enableChain || 0,
      sourceTestCaseId: sourceTestCaseId || null,
      fieldMappings: fieldMappings || null,
      category: apiInterface.category || null,
      tags: apiInterface.tags || null
    };
    
    databaseLogger.debug('创建测试用例数据', { testCaseData });
    const testCase = await TestCase.create(testCaseData);
    databaseLogger.info('测试用例创建成功', { id: testCase.id, name });
    
    // 更新 API 接口状态为已添加用例
    await apiInterface.update({ status: 'done' });
    
    const responseData = testCase.toJSON();
    // 添加接口信息
    responseData.apiName = `${apiInterface.method} ${apiInterface.path}`;
    responseData.uri = apiInterface.path;
    
    const duration = Date.now() - startTime;
    businessLogger.info('测试用例创建完成', {
      id: testCase.id,
      name,
      duration: `${duration}ms`
    });
    
    res.status(201).json(responseData);
  } catch (error) {
    const duration = Date.now() - startTime;
    businessLogger.error('创建测试用例失败', {
      apiId: req.body.apiId,
      name: req.body.name,
      duration: `${duration}ms`,
      error: error.message,
      stack: error.stack
    });
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取所有测试用例（支持分页和搜索）
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getTestCases = async (req, res) => {
  try {
    const { name, apiName, uri, category, tags, page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);
    const Op = require('sequelize').Op;
    
    // 构建查询条件
    const where = {};
    if (name) {
      where.name = { [Op.like]: `%${name}%` };
    }
    if (apiName) {
      where['$ApiInterface.path$'] = { [Op.like]: `%${apiName}%` };
    }
    if (uri) {
      where['$ApiInterface.path$'] = { [Op.like]: `%${uri}%` };
    }
    if (category) {
      where['$ApiInterface.category$'] = category;
    }
    if (tags) {
      where['$ApiInterface.tags$'] = tags;
    }
    
    // 分页查询，包含关联的 ApiInterface 信息
    const { count, rows } = await TestCase.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [{
        model: require('../models').ApiInterface,
        attributes: ['id', 'path', 'method', 'summary', 'category', 'tags']
      }]
    });
    
    // 解析 expectedResult 和 assertionCondition 字段，并添加 apiName
    const testCases = rows.map(tc => {
      const data = tc.toJSON();
      data.expectedResult = parseExpectedResult(data.expectedResult);
      data.assertionCondition = parseExpectedResult(data.assertionCondition);
      // 添加 apiName 和 uri 字段
      if (data.ApiInterface) {
        data.apiName = `${data.ApiInterface.method} ${data.ApiInterface.path}`;
        data.uri = data.ApiInterface.path;
        // 如果测试用例没有 category/tags，从关联接口同步
        if (!data.category && data.ApiInterface.category) {
          data.category = data.ApiInterface.category;
        }
        if (!data.tags && data.ApiInterface.tags) {
          data.tags = data.ApiInterface.tags;
        }
        delete data.ApiInterface;
      }
      return data;
    });
    
    res.status(200).json({
      list: testCases,
      total: count,
      page: parseInt(page),
      pageSize: limit
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取单个测试用例
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getTestCase = async (req, res) => {
  try {
    const testCase = await TestCase.findByPk(req.params.id, {
      include: [{
        model: require('../models').ApiInterface,
        attributes: ['id', 'path', 'method', 'summary', 'category', 'tags']
      }]
    });
    if (!testCase) return res.status(404).json({ message: 'Test case not found' });
    const responseData = testCase.toJSON();
    responseData.expectedResult = parseExpectedResult(responseData.expectedResult);
    // 添加接口信息
    if (responseData.ApiInterface) {
      responseData.apiName = `${responseData.ApiInterface.method} ${responseData.ApiInterface.path}`;
      responseData.uri = responseData.ApiInterface.path;
      delete responseData.ApiInterface;
    }
    res.status(200).json(responseData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 更新测试用例
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.updateTestCase = async (req, res) => {
  try {
    const testCase = await TestCase.findByPk(req.params.id, {
      include: [{
        model: require('../models').ApiInterface,
        attributes: ['id', 'path', 'method', 'summary']
      }]
    });
    if (!testCase) return res.status(404).json({ message: 'Test case not found' });
    
    // 如果传入了 method 字段，允许更新
    if (req.body.method !== undefined) {
      req.body.method = req.body.method || null;
    }
    
    // 处理价格计算参数：合并到 requestParams 中保存
    const { enablePriceCalc, symbol, side } = req.body;
    if (enablePriceCalc && symbol) {
      let requestParams = req.body.requestParams;
      if (!requestParams) {
        requestParams = {};
      } else if (Array.isArray(requestParams)) {
        requestParams = Object.assign({}, requestParams);
      }
      requestParams._priceCalc = true;
      requestParams._priceSymbol = symbol;
      requestParams._priceSide = side || 'BUY';
      req.body.requestParams = requestParams;
    }
    // 移除独立字段，避免数据库报错（表中没有这些列）
    delete req.body.enablePriceCalc;
    delete req.body.symbol;
    delete req.body.side;
    
    await testCase.update(req.body);
    
    const responseData = testCase.toJSON();
    // 添加接口信息
    if (responseData.ApiInterface) {
      responseData.apiName = `${responseData.ApiInterface.method} ${responseData.ApiInterface.path}`;
      responseData.uri = responseData.ApiInterface.path;
      delete responseData.ApiInterface;
    }
    res.status(200).json(responseData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 删除测试用例
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.deleteTestCase = async (req, res) => {
  try {
    const testCase = await TestCase.findByPk(req.params.id);
    if (!testCase) return res.status(404).json({ message: 'Test case not found' });
    
    // 检查是否有测试任务关联了这个测试用例
    const TestTask = require('../models').TestTask;
    const allTasks = await TestTask.findAll();
    
    const relatedTasks = [];
    for (const task of allTasks) {
      let testCaseIds = [];
      try {
        testCaseIds = task.testCaseIds ? JSON.parse(task.testCaseIds) : [];
      } catch (e) {
        testCaseIds = [];
      }
      
      if (testCaseIds.includes(testCase.id)) {
        relatedTasks.push({
          id: task.id,
          name: task.name
        });
      }
    }
    
    // 如果有关联的测试任务，返回错误提示
    if (relatedTasks.length > 0) {
      const taskNames = relatedTasks.map(t => t.name).join('、');
      return res.status(400).json({
        error: '该测试用例已被测试任务关联，无法删除',
        relatedTasks: relatedTasks,
        message: `请先在以下测试任务中取消关联：${taskNames}`
      });
    }
    
    // 获取关联的 API 接口 ID
    const apiId = testCase.apiId;
    
    // 删除测试用例
    await testCase.destroy();
    
    // 检查是否还有其他测试用例关联到这个 API 接口
    const remainingTestCases = await TestCase.count({
      where: { apiId }
    });
    
    // 如果没有其他测试用例，更新 API 接口状态为 pending
    if (remainingTestCases === 0) {
      const ApiInterface = require('../models').ApiInterface;
      await ApiInterface.update({ status: 'pending' }, {
        where: { id: apiId }
      });
    }
    
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 执行测试用例
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.executeTestCase = async (req, res) => {
  try {
    const testCase = await TestCase.findByPk(req.params.id);
    if (!testCase) return res.status(404).json({ message: 'Test case not found' });

    // 获取关联的 API 接口
    const apiInterface = await testCase.getApiInterface();
    
    // 从请求体中获取环境配置和签名配置（如果没有则使用第一个环境）
    const { environmentId, signerConfigId } = req.body;
    
    // 获取环境配置
    const Environment = require('../models').Environment;
    const environment = environmentId 
      ? await Environment.findByPk(environmentId)
      : await Environment.findOne({ limit: 1 });

    if (!environment) {
      return res.status(400).json({ error: 'No environment configured' });
    }

    // 获取签名配置
    let apiKey = null;
    let apiSecret = null;
    let signType = 'frontend'; // 默认使用 frontend 签名方式
    
    if (signerConfigId) {
      const SignerConfig = require('../models').SignerConfig;
      const signerConfig = await SignerConfig.findByPk(signerConfigId);
      if (signerConfig) {
        apiKey = signerConfig.apiKey;
        apiSecret = signerConfig.apiSecret;
        // 使用签名配置中的 type 字段作为签名类型
        signType = signerConfig.type || 'frontend';
      }
    }
    
    const env = environment;
    // 使用环境和签名配置创建 APIClient
    const apiClient = new APIClient(
      apiKey,
      apiSecret,
      env.baseUrl
    );

    // 优先使用测试用例的 method，如果没有则使用 API 接口的 method
    const method = testCase.method || apiInterface.method;
    let requestParams = typeof testCase.requestParams === 'string' ? JSON.parse(testCase.requestParams) : (testCase.requestParams || {});
    let apiResponse = null;
    let statusCode = null;

    // 处理字段映射（接口联动）
    let variables = {};
    if (testCase.enableChain && testCase.sourceTestCaseId && testCase.fieldMappings) {
      let fieldMappings = testCase.fieldMappings;
      if (typeof fieldMappings === 'string') {
        try {
          fieldMappings = JSON.parse(fieldMappings);
        } catch (e) {
          fieldMappings = [];
        }
      }
      
      if (fieldMappings && fieldMappings.length > 0) {
        businessLogger.info('[执行测试用例] 启用了接口联动，开始执行前置测试用例', {
          testCaseId: testCase.id,
          sourceTestCaseId: testCase.sourceTestCaseId,
          fieldMappingsCount: fieldMappings.length
        });
        
        // 构建签名配置对象
        const signerConfig = signerConfigId ? {
          apiKey,
          apiSecret,
          type: signType
        } : null;
        
        // 执行前置测试用例并获取变量
        variables = await executeSourceTestCase(
          testCase.sourceTestCaseId,
          fieldMappings,
          environment,
          signerConfig
        );
        
        businessLogger.info('[执行测试用例] 变量替换完成', {
          testCaseId: testCase.id,
          variables
        });
      }
    }

    // 处理价格计算（从 requestParams 中读取配置，兼容新旧字段名）
    const priceCalcEnabled = requestParams && (requestParams._priceCalc || requestParams.enablePriceCalc);
    const priceSymbol = requestParams && (requestParams._priceSymbol || requestParams.symbol);
    const priceSide = requestParams && (requestParams._priceSide || requestParams.side);
    if (priceCalcEnabled && priceSymbol) {
      try {
        businessLogger.info('[执行测试用例] 开始计算价格', {
          testCaseId: testCase.id,
          symbol: priceSymbol,
          side: priceSide
        });
        const calculatedPrice = await apiClient.priceManager.calculateOrderPrice(priceSymbol, priceSide);
        if (calculatedPrice !== null) {
          variables.price = calculatedPrice;
          businessLogger.info('[执行测试用例] 价格计算成功', {
            testCaseId: testCase.id,
            symbol: priceSymbol,
            side: priceSide,
            price: calculatedPrice
          });
        } else {
          businessLogger.warn('[执行测试用例] 价格计算失败', {
            testCaseId: testCase.id,
            symbol: priceSymbol,
            side: priceSide
          });
        }
      } catch (error) {
        businessLogger.error('[执行测试用例] 价格计算异常', {
          testCaseId: testCase.id,
          error: error.message
        });
      }
    }

    // 统一替换变量（同时处理字段映射变量和 {{price}}）
    if (Object.keys(variables).length > 0) {
      requestParams = replaceVariablesInParams(requestParams, variables);
    }
    // 移除价格计算内部字段，不发送给 API（兼容新旧字段名）
    if (requestParams) {
      delete requestParams._priceCalc;
      delete requestParams._symbol;
      delete requestParams._side;
      delete requestParams._priceSymbol;
      delete requestParams._priceSide;
      delete requestParams.enablePriceCalc;
      // 如果只剩数字 key（如 {"0":{...}}），转回数组格式
      if (!Array.isArray(requestParams) && typeof requestParams === 'object') {
        const internalFields = ['_priceCalc', '_symbol', '_side', '_priceSymbol', '_priceSide', 'enablePriceCalc', 'symbol', 'side'];
        const keys = Object.keys(requestParams).filter(k => !internalFields.includes(k));
        if (keys.length > 0 && keys.every(k => /^\d+$/.test(k))) {
          const arr = [];
          for (let i = 0; i < keys.length; i++) {
            if (requestParams[i] !== undefined) arr.push(requestParams[i]);
          }
          if (arr.length === keys.length) requestParams = arr;
        }
      }
    }

    try {
      businessLogger.info('[执行测试用例] 开始发送请求', {
        testCaseId: testCase.id,
        testCaseName: testCase.name,
        method,
        uri: apiInterface.path,
        baseUrl: env.baseUrl,
        fullUrl: `${env.baseUrl}${apiInterface.path}`,
        signType,
        hasApiKey: !!apiKey,
        hasApiSecret: !!apiSecret,
        requestParamsSize: JSON.stringify(requestParams).length
      });
      
      businessLogger.debug('[执行测试用例] 请求详细参数', {
        testCaseId: testCase.id,
        method,
        uri: apiInterface.path,
        baseUrl: env.baseUrl,
        signType,
        apiKey: apiKey ? apiKey.substring(0, 8) + '***' : null,
        requestParams
      });
      
      // 发送 API 请求
      const response = await apiClient.request(
        method,
        apiInterface.path,
        requestParams,
        null,
        signType
      );
      apiResponse = response.data;
      statusCode = response.status || 200;
      
      businessLogger.info('[执行测试用例] 请求成功', {
        testCaseId: testCase.id,
        method,
        uri: apiInterface.path,
        statusCode,
        responseTime: Date.now()
      });
      
      businessLogger.debug('[执行测试用例] 响应结果', {
        testCaseId: testCase.id,
        statusCode,
        apiResponse
      });
    } catch (error) {
      businessLogger.error('[执行测试用例] 请求失败', {
        testCaseId: testCase.id,
        method,
        uri: apiInterface.path,
        error: error.message,
        responseData: error.response?.data
      });
      return res.status(500).json({ 
        error: 'API request failed', 
        details: error.message 
      });
    }

    // 解析断言配置
    let assertions = [];
    
    // 优先从 expectedResult 中解析多个断言
    if (testCase.expectedResult) {
      const expectedResult = typeof testCase.expectedResult === 'string' 
        ? JSON.parse(testCase.expectedResult) 
        : testCase.expectedResult;
      
      if (expectedResult && expectedResult.assertions && Array.isArray(expectedResult.assertions)) {
        assertions = expectedResult.assertions;
      }
    }
    
    // 如果没有多个断言，从 assertionCondition 中解析单个断言
    if (assertions.length === 0 && testCase.assertionCondition) {
      const condition = typeof testCase.assertionCondition === 'string' 
        ? JSON.parse(testCase.assertionCondition) 
        : testCase.assertionCondition;
      
      if (condition && condition.type) {
        assertions = [condition];
      }
    }

    // 验证所有断言
    const assertionResults = [];
    
    for (const assertion of assertions) {
      let actualValue = null;
      let expectedValue = null;
      let valid = false;
      let message = '';

      switch (assertion.type) {
        case 'statusCode':
          // 状态码断言
          actualValue = String(statusCode);
          expectedValue = String(assertion.value);
          valid = validateAssertion(actualValue, expectedValue, assertion.operator);
          message = valid ? '断言通过' : `断言失败：期望状态码 "${expectedValue}"，实际状态码 "${actualValue}"`;
          break;
          
        case 'jsonPath':
          // JSONPath 断言
          actualValue = extractJsonValue(apiResponse, assertion.field);
          
          // 处理 "不为空" 操作符
          if (assertion.operator === 'not_empty') {
            // 检查值是否为空：null, undefined, 空字符串, 空数组, 空对象
            const isEmpty = actualValue === null || 
                           actualValue === undefined || 
                           actualValue === '' || 
                           (Array.isArray(actualValue) && actualValue.length === 0) ||
                           (typeof actualValue === 'object' && actualValue !== null && Object.keys(actualValue).length === 0);
            valid = !isEmpty;
            expectedValue = '不为空';
            actualValue = actualValue === null ? 'null' : 
                         actualValue === undefined ? 'undefined' : 
                         typeof actualValue === 'object' ? JSON.stringify(actualValue) : String(actualValue);
            message = valid ? '断言通过：字段不为空' : `断言失败：字段为空或不存在 (路径: ${assertion.field})`;
          } else {
            // 其他操作符（equals, contains, not_equals）
            expectedValue = assertion.value;
            valid = validateAssertion(actualValue, expectedValue, assertion.operator);
            message = valid ? '断言通过' : `断言失败：期望值 "${expectedValue}"，实际值 "${actualValue}"`;
          }
          break;
          
        case 'db_assertion':
          // 业务数据库断言
          const businessValue = await TestCase.queryBusinessDatabase(testCase);
          if (businessValue === null) {
            valid = false;
            message = '业务数据库查询失败或无数据';
          } else {
            actualValue = String(businessValue);
            expectedValue = String(assertion.value);
            valid = validateAssertion(actualValue, expectedValue, assertion.operator);
            message = valid ? '断言通过' : `断言失败：期望值 "${expectedValue}"，实际值 "${actualValue}"`;
          }
          break;
          
        default:
          valid = false;
          message = `不支持的断言类型：${assertion.type}`;
          break;
      }
      
      assertionResults.push({
        type: assertion.type,
        field: assertion.field,
        expectedValue: expectedValue,
        actualValue: actualValue,
        valid: valid,
        message: message
      });
    }

    // 判断整体断言结果（所有断言都通过才算通过）
    const allValid = assertionResults.every(result => result.valid);
    
    // 更新测试用例状态
    const updateData = {
      status: allValid ? 'pass' : 'fail'
    };
    await testCase.update(updateData);

    // 返回执行结果
    res.status(200).json({
      testCaseId: testCase.id,
      apiResponse: apiResponse,
      statusCode: statusCode,
      assertionResults: assertionResults,
      assertionResult: {
        valid: allValid,
        message: allValid ? '所有断言通过' : '部分断言失败'
      },
      executionTime: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 验证断言
 * @param {any} actualValue - 实际值
 * @param {any} expectedValue - 期望值
 * @param {string} operator - 操作符
 * @returns {boolean} 断言是否通过
 */
function validateAssertion(actualValue, expectedValue, operator) {
  const actualStr = String(actualValue);
  const expectedStr = String(expectedValue);
  
  switch (operator) {
    case 'equals':
      return actualStr === expectedStr;
    case 'contains':
      return actualStr.includes(expectedStr);
    case 'not_equals':
      return actualStr !== expectedStr;
    default:
      return false;
  }
}