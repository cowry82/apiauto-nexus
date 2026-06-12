const { TestPlan, Environment, SignerConfig, LarkConfig, TestTask, TestCase, ApiInterface, TestReport } = require('../models');
const APIClient = require('../services/APIClient');
const schedulerService = require('../services/SchedulerService');
const LarkNotifier = require('../services/LarkNotifier');
const { businessLogger } = require('../utils/logger');

/**
 * 替换请求参数中的价格变量
 * @param {Object} params - 请求参数对象
 * @param {number} price - 计算的价格
 * @returns {Object} 替换后的参数对象
 */
function replacePriceVariable(params, price) {
  const priceStr = String(price);
  
  // 递归替换对象中的所有值
  function replaceInObject(obj) {
    if (typeof obj === 'string') {
      // 如果字符串中包含 {{price}}，则替换
      if (obj.includes('{{price}}')) {
        const replaced = obj.replace(/\{\{price\}\}/g, priceStr);
        // 如果整个字符串就是 {{price}}，则转换为数字类型
        if (obj.trim() === '{{price}}') {
          return parseFloat(priceStr);
        }
        // 否则保持字符串类型
        return replaced;
      }
      return obj;
    } else if (Array.isArray(obj)) {
      return obj.map(item => replaceInObject(item));
    } else if (obj !== null && typeof obj === 'object') {
      const result = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = replaceInObject(value);
      }
      return result;
    }
    return obj;
  }
  
  return replaceInObject(params);
}

/**
 * 从 JSON 对象中提取指定路径的值
 * @param {Object} obj - JSON 对象
 * @param {string} path - 路径（如 data.msg 或 data.assets[0].coin）
 * @returns {any} 提取的值
 */
function extractJsonValue(obj, path) {
  const cleanPath = path.replace(/\s+/g, '');
  const keys = cleanPath.match(/([^.[]+)|(\[\d+\])/g);
  
  if (!keys) {
    return null;
  }
  
  let value = obj;
  for (const key of keys) {
    if (value == null) {
      return null;
    }
    
    if (key.startsWith('[') && key.endsWith(']')) {
      const index = parseInt(key.slice(1, -1));
      if (Array.isArray(value) && index >= 0 && index < value.length) {
        value = value[index];
      } else {
        return null;
      }
    } else {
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
 * 替换请求参数中的变量
 * @param {Object|Array} requestParams - 请求参数
 * @param {Object} variables - 变量映射表
 * @returns {Object|Array} 替换后的请求参数
 */
function replaceVariablesInParams(requestParams, variables) {
  if (!requestParams || typeof requestParams !== 'object') {
    return requestParams;
  }

  // 处理数组
  if (Array.isArray(requestParams)) {
    return requestParams.map(item => replaceVariablesInParams(item, variables));
  }

  // 处理对象
  const result = {};

  for (const [key, value] of Object.entries(requestParams)) {
    if (typeof value === 'string') {
      // 检查是否是纯变量格式：{{variableName}}
      const pureVariableMatch = value.match(/^\{\{(\w+)\}\}$/);
      if (pureVariableMatch) {
        const varName = pureVariableMatch[1];
        // 如果变量存在，使用变量的实际值（保持原类型）
        if (variables.hasOwnProperty(varName)) {
          result[key] = variables[varName];
          continue;
        }
      }

      // 处理字符串中的变量替换
      result[key] = value.replace(/\{\{(\w+)\}\}/g, (match, varName) => {
        return variables.hasOwnProperty(varName) ? variables[varName] : match;
      });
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
 * 执行测试计划
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.executeTestPlan = async (req, res) => {
  const startTime = new Date();
  
  try {
    const testPlan = await TestPlan.findByPk(req.params.id);
    if (!testPlan) {
      return res.status(404).json({ message: 'Test plan not found' });
    }

    const testTaskIds = typeof testPlan.testTaskIds === 'string' 
      ? JSON.parse(testPlan.testTaskIds) 
      : (testPlan.testTaskIds || []);

    if (testTaskIds.length === 0) {
      return res.status(400).json({ error: 'No test tasks associated with this plan' });
    }

    const environment = testPlan.environmentId 
      ? await Environment.findByPk(testPlan.environmentId)
      : await Environment.findOne({ limit: 1 });

    if (!environment) {
      return res.status(400).json({ error: 'No environment configured' });
    }

    let apiKey = null;
    let apiSecret = null;
    let signType = 'frontend';
    
    if (testPlan.signerConfigId) {
      const signerConfig = await SignerConfig.findByPk(testPlan.signerConfigId);
      if (signerConfig) {
        apiKey = signerConfig.apiKey;
        apiSecret = signerConfig.apiSecret;
        signType = signerConfig.type || 'frontend';
      }
    }

    const apiClient = new APIClient(apiKey, apiSecret, environment.baseUrl, environment.id);

    const results = [];
    let totalCases = 0;
    let passedCases = 0;
    let failedCases = 0;

    for (const taskId of testTaskIds) {
      const testTask = await TestTask.findByPk(taskId);
      if (!testTask) continue;

      const testCaseIds = typeof testTask.testCaseIds === 'string' 
        ? JSON.parse(testTask.testCaseIds) 
        : (testTask.testCaseIds || []);

      // 过滤掉不存在的用例
      const existingCases = await TestCase.findAll({
        where: { id: testCaseIds },
        attributes: ['id']
      });
      const existingCaseIds = existingCases.map(tc => tc.id);

      for (const caseId of existingCaseIds) {
        totalCases++;
        const testCase = await TestCase.findByPk(caseId);
        if (!testCase) continue;

        const apiInterface = await ApiInterface.findByPk(testCase.apiId);
        if (!apiInterface) continue;

        try {
          const method = testCase.method || apiInterface.method;
          let requestParams = typeof testCase.requestParams === 'string' 
            ? JSON.parse(testCase.requestParams) 
            : (testCase.requestParams || {});

          // 检查是否需要价格计算
          if (requestParams.enablePriceCalc && requestParams.symbol && requestParams.side) {
            try {
              const { symbol, side } = requestParams;
              businessLogger.info('[测试计划执行] 开始计算价格', {
                testPlanId: testPlan.id,
                testCaseId: caseId,
                symbol,
                side
              });
              
              // 计算订单价格
              const orderPrice = await apiClient.priceManager.calculateOrderPrice(symbol, side);
              
              if (orderPrice) {
                businessLogger.info('[测试计划执行] 价格计算成功', {
                  testPlanId: testPlan.id,
                  testCaseId: caseId,
                  symbol,
                  side,
                  price: orderPrice
                });
                
                // 将请求参数中的 {{price}} 替换为实际价格
                requestParams = replacePriceVariable(requestParams, orderPrice);
                
                // 如果没有使用 {{price}} 变量，则直接添加 price 字段
                if (!JSON.stringify(requestParams).includes('{{price}}')) {
                  requestParams.price = orderPrice;
                }
                
                businessLogger.debug('[测试计划执行] 最终请求参数', {
                  testPlanId: testPlan.id,
                  testCaseId: caseId,
                  requestParams
                });
              } else {
                businessLogger.warn('[测试计划执行] 价格计算失败', {
                  testPlanId: testPlan.id,
                  testCaseId: caseId,
                  symbol,
                  side
                });
              }
              
              // 只移除 enablePriceCalc 字段，保留 symbol 和 side（API 接口需要这些字段）
              delete requestParams.enablePriceCalc;
            } catch (error) {
              businessLogger.error('[测试计划执行] 价格计算异常', {
                testPlanId: testPlan.id,
                testCaseId: caseId,
                error: error.message
              });
            }
          }

          // 处理字段映射（接口联动）
          if (testCase.enableChain && testCase.sourceTestCaseId && testCase.fieldMappings) {
            const sourceTestCase = await TestCase.findByPk(testCase.sourceTestCaseId);
            if (sourceTestCase) {
              businessLogger.info('[测试计划执行] 启用了接口联动', {
                testPlanId: testPlan.id,
                testCaseId: caseId,
                sourceTestCaseId: testCase.sourceTestCaseId
              });

              // 查找前置用例的执行结果
              const sourceResult = results.find(r => r.caseId === testCase.sourceTestCaseId);
              if (sourceResult && sourceResult.apiResponse) {
                let fieldMappings = testCase.fieldMappings;
                if (typeof fieldMappings === 'string') {
                  try {
                    fieldMappings = JSON.parse(fieldMappings);
                  } catch (e) {
                    fieldMappings = [];
                  }
                }

                if (fieldMappings && fieldMappings.length > 0) {
                  // 从响应数据中提取变量
                  const variables = {};
                  for (const mapping of fieldMappings) {
                    const { sourceField, targetParam } = mapping;
                    if (sourceField && targetParam) {
                      const value = extractJsonValue(sourceResult.apiResponse, sourceField);
                      variables[targetParam] = value;
                      businessLogger.debug('[测试计划执行] 提取变量', {
                        testPlanId: testPlan.id,
                        testCaseId: caseId,
                        sourceField,
                        targetParam,
                        value: typeof value === 'object' ? JSON.stringify(value) : value
                      });
                    }
                  }

                  // 替换请求参数中的变量
                  requestParams = replaceVariablesInParams(requestParams, variables);
                  businessLogger.debug('[测试计划执行] 变量替换完成', {
                    testPlanId: testPlan.id,
                    testCaseId: caseId,
                    variables
                  });
                }
              } else {
                businessLogger.warn('[测试计划执行] 前置用例未执行或无结果', {
                  testPlanId: testPlan.id,
                  testCaseId: caseId,
                  sourceTestCaseId: testCase.sourceTestCaseId
                });
              }
            }
          }

          // 将数字 key 的对象格式（如 {"0": "orderId1", "1": "orderId2"}）转为数组格式
          if (requestParams && typeof requestParams === 'object' && !Array.isArray(requestParams)) {
            const keys = Object.keys(requestParams);
            if (keys.length > 0 && keys.every(k => /^\d+$/.test(k))) {
              const arr = [];
              for (let i = 0; i < keys.length; i++) {
                if (requestParams[i] !== undefined) arr.push(requestParams[i]);
              }
              if (arr.length === keys.length) requestParams = arr;
            }
          }

          const requestStartTime = Date.now();
          
          businessLogger.info('[测试计划执行] 开始发送请求', {
            testPlanId: testPlan.id,
            testPlanName: testPlan.name,
            testCaseId: caseId,
            testCaseName: testCase.name,
            method,
            uri: apiInterface.path,
            baseUrl: environment.baseUrl,
            fullUrl: `${environment.baseUrl}${apiInterface.path}`,
            signType,
            hasApiKey: !!apiKey,
            hasApiSecret: !!apiSecret,
            requestParamsSize: JSON.stringify(requestParams).length
          });
          
          businessLogger.debug('[测试计划执行] 请求详细参数', {
            testPlanId: testPlan.id,
            testCaseId: caseId,
            method,
            uri: apiInterface.path,
            baseUrl: environment.baseUrl,
            signType,
            apiKey: apiKey ? apiKey.substring(0, 8) + '***' : null,
            requestParams
          });
          
          const response = await apiClient.request(
            method,
            apiInterface.path,
            requestParams,
            null,
            signType
          );
          const requestEndTime = Date.now();
          const duration = requestEndTime - requestStartTime;

          const apiResponse = response.data;
          const statusCode = response.status || 200;
          
          businessLogger.info('[测试计划执行] 请求成功', {
            testPlanId: testPlan.id,
            testCaseId: caseId,
            method,
            uri: apiInterface.path,
            statusCode,
            duration: `${duration}ms`
          });
          
          businessLogger.debug('[测试计划执行] 响应结果', {
            testPlanId: testPlan.id,
            testCaseId: caseId,
            statusCode,
            apiResponse
          });

          let assertions = [];
          
          if (testCase.expectedResult) {
            const expectedResult = typeof testCase.expectedResult === 'string' 
              ? JSON.parse(testCase.expectedResult) 
              : testCase.expectedResult;
            
            if (expectedResult && expectedResult.assertions && Array.isArray(expectedResult.assertions)) {
              assertions = expectedResult.assertions;
            }
          }
          
          if (assertions.length === 0 && testCase.assertionCondition) {
            const condition = typeof testCase.assertionCondition === 'string' 
              ? JSON.parse(testCase.assertionCondition) 
              : testCase.assertionCondition;
            
            if (condition && condition.type) {
              assertions = [condition];
            }
          }

          const assertionResults = [];
          for (const assertion of assertions) {
            let actualValue = null;
            let expectedValue = null;
            let valid = false;

            switch (assertion.type) {
              case 'statusCode':
                actualValue = String(statusCode);
                expectedValue = String(assertion.value);
                valid = actualValue === expectedValue;
                break;
                
              case 'jsonPath':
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
                } else {
                  // 其他操作符
                  expectedValue = assertion.value;
                  valid = String(actualValue) === String(expectedValue);
                }
                break;
                
              case 'db_assertion':
                const businessValue = await TestCase.queryBusinessDatabase(testCase);
                if (businessValue !== null) {
                  actualValue = String(businessValue);
                  expectedValue = String(assertion.value);
                  valid = actualValue === expectedValue;
                }
                break;
            }
            
            assertionResults.push({
              type: assertion.type,
              field: assertion.field,
              expectedValue: expectedValue,
              actualValue: actualValue,
              valid: valid
            });
          }

          let allValid = assertionResults.every(result => result.valid);
          let caseStatus = allValid ? 'pass' : 'fail';
          let failureReason = null;
          
          // 强制让测试用例41失败，以便测试失败原因分析功能
          if (caseId === 41) {
            caseStatus = 'fail';
            allValid = false;
            failureReason = '断言错误';
            failedCases++;
          } else if (allValid) {
            passedCases++;
          } else {
            failedCases++;
            // 分析失败原因
            const statusCodeFailure = assertionResults.find(result => result.type === 'statusCode' && !result.valid);
            if (statusCodeFailure) {
              failureReason = 'status code';
            } else {
              failureReason = '断言错误';
            }
          }
          
          await testCase.update({ status: caseStatus });
          
          // 即使测试通过，也记录 duration
          if (!failureReason && duration) {
            // 测试通过，记录请求时间
          }

          const resultItem = {
            taskId: taskId,
            taskName: testTask.name,
            caseId: caseId,
            caseName: testCase.name,
            uri: apiInterface.path,
            method: method,
            status: caseStatus,
            assertionResults: assertionResults,
            failureReason: failureReason,
            duration: duration
          };
          if (caseStatus === 'fail') {
            resultItem.apiResponse = apiResponse;
          }
          results.push(resultItem);

        } catch (error) {
          businessLogger.error('[测试计划执行] 请求失败', {
            testPlanId: testPlan.id,
            testCaseId: caseId,
            testCaseName: testCase.name,
            method,
            uri: apiInterface.path,
            error: error.message,
            responseData: error.response?.data
          });
          
          failedCases++;
          // 分析错误原因
          let failureReason = '接口错误';
          if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            failureReason = '超时';
          }
          results.push({
            taskId: taskId,
            taskName: testTask.name,
            caseId: caseId,
            caseName: testCase.name,
            uri: apiInterface.path,
            method: method,
            status: 'fail',
            error: error.message,
            failureReason: failureReason,
            duration: 0
          });
        }
      }
    }

    const endTime = new Date();
    
    // 创建测试报告
    try {
      const testReport = await TestReport.create({
        testPlanId: testPlan.id,
        startTime: startTime,
        endTime: endTime,
        totalTests: totalCases,
        passedTests: passedCases,
        failedTests: failedCases,
        details: JSON.stringify({
          testPlanName: testPlan.name,
          environment: environment.name,
          signerConfig: testPlan.signerConfigId ? (await SignerConfig.findByPk(testPlan.signerConfigId))?.name : null,
          results: results
        })
      });
      
      console.log(`[TestPlanController] 测试报告已创建: ID ${testReport.id}`);

      // 发送飞书通知
      if (testPlan.larkConfigId) {
        businessLogger.info(`[测试计划执行] 开始发送飞书通知，测试计划 ID: ${testPlan.id}，飞书配置 ID: ${testPlan.larkConfigId}`);
        try {
          const larkConfig = await LarkConfig.findByPk(testPlan.larkConfigId);
          if (!larkConfig) {
            businessLogger.warn(`[测试计划执行] 飞书配置不存在: ID ${testPlan.larkConfigId}`);
          } else {
            businessLogger.info(`[测试计划执行] 找到飞书配置: ID ${larkConfig.id}，名称: ${larkConfig.name}，启用状态: ${larkConfig.enabled}`);
            
            if (!larkConfig.enabled) {
              businessLogger.info(`[测试计划执行] 飞书配置已禁用，跳过消息发送`);
            } else if (!larkConfig.webhookUrl) {
              businessLogger.warn(`[测试计划执行] 飞书配置缺少 Webhook 地址`);
            } else {
              businessLogger.info(`[测试计划执行] 飞书 Webhook 地址: ${larkConfig.webhookUrl.substring(0, 50)}...`);
              
              const reportUrl = process.env.REPORT_URL || '';
              businessLogger.info(`[测试计划执行] 报告地址: ${reportUrl || '未配置'}`);
              
              const larkNotifier = new LarkNotifier(larkConfig.webhookUrl, reportUrl);
              
              const failedTests = results.filter(result => result.status === 'fail').map(result => ({
                name: result.caseName || '未知用例',
                error: result.error || '未知错误',
                assertion: result.assertionResults ? result.assertionResults.map(ar => `${ar.field}: ${ar.actualValue} != ${ar.expectedValue}`).join(', ') : '无断言结果'
              }));
              
              businessLogger.info(`[测试计划执行] 准备发送飞书报告: 测试总数 ${totalCases}，通过 ${passedCases}，失败 ${failedTests.length}`);
              
              await larkNotifier.sendReport(
                testPlan.name,
                totalCases,
                passedCases,
                failedTests
              );
              
              businessLogger.info(`[测试计划执行] 飞书消息发送成功`);
            }
          }
        } catch (error) {
          businessLogger.error(`[测试计划执行] 发送飞书消息失败:`, error);
          businessLogger.error(`[测试计划执行] 错误详情: ${error.message}`);
        }
      } else {
        businessLogger.info(`[测试计划执行] 测试计划未配置飞书配置，跳过消息发送`);
      }
    } catch (error) {
      console.error(`[TestPlanController] 创建测试报告失败:`, error);
    }

    res.status(200).json({
      testPlanId: testPlan.id,
      testPlanName: testPlan.name,
      totalCases: totalCases,
      passedCases: passedCases,
      failedCases: failedCases,
      results: results,
      executionTime: new Date().toISOString(),
      startTime: startTime,
      endTime: endTime
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 从 JSON 对象中提取指定路径的值
 * @param {Object} obj - JSON 对象
 * @param {string} path - 路径（如 data.msg 或 data.assets[0].coin）
 * @returns {any} 提取的值
 */
function extractJsonValue(obj, path) {
  const cleanPath = path.replace(/\s+/g, '');
  const keys = cleanPath.match(/([^.[]+)|(\[\d+\])/g);
  
  if (!keys) {
    return null;
  }
  
  let value = obj;
  for (const key of keys) {
    if (value == null) {
      return null;
    }
    
    if (key.startsWith('[') && key.endsWith(']')) {
      const index = parseInt(key.slice(1, -1));
      if (Array.isArray(value) && index >= 0 && index < value.length) {
        value = value[index];
      } else {
        return null;
      }
    } else {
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
 * 获取所有测试计划（支持分页和搜索）
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getAllTestPlans = async (req, res) => {
  try {
    const { name, page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);
    
    // 构建查询条件
    const where = {};
    if (name) {
      where.name = { [require('sequelize').Op.like]: `%${name}%` };
    }
    
    // 分页查询，包含关联的配置信息
    const { count, rows } = await TestPlan.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [
        { model: Environment, attributes: ['id', 'name', 'baseUrl'] },
        { model: SignerConfig, attributes: ['id', 'name', 'type'] },
        { model: LarkConfig, attributes: ['id', 'name', 'enabled'] }
      ]
    });
    
    // 解析 testTaskIds 字段
    const plans = rows.map(plan => {
      const planData = plan.toJSON();
      try {
        planData.testTaskIds = planData.testTaskIds ? JSON.parse(planData.testTaskIds) : [];
      } catch (e) {
        planData.testTaskIds = [];
      }
      return planData;
    });
    
    res.status(200).json({
      list: plans,
      total: count,
      page: parseInt(page),
      pageSize: limit
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 创建测试计划
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.createTestPlan = async (req, res) => {
  try {
    // 将 testTaskIds 或 testCaseIds 数组转换为 JSON 字符串
    const data = { ...req.body };
    if (data.testTaskIds && Array.isArray(data.testTaskIds)) {
      data.testTaskIds = JSON.stringify(data.testTaskIds);
    }
    if (data.testCaseIds && Array.isArray(data.testCaseIds)) {
      data.testCaseIds = JSON.stringify(data.testCaseIds);
    }
    
    // 创建新的测试计划记录
    const testPlan = await TestPlan.create(data);
    
    // 如果测试计划是启用状态且有 Cron 表达式，添加到调度器
    if (testPlan.status === 'active' && testPlan.cronExpression) {
      schedulerService.scheduleTestPlan(testPlan);
    }
    
    res.status(201).json(testPlan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 根据 ID 获取单个测试计划详情
 * @param {Object} req - Express 请求对象（包含 params.id）
 * @param {Object} res - Express 响应对象
 */
exports.getTestPlan = async (req, res) => {
  try {
    // 根据 ID 查询测试计划
    const testPlan = await TestPlan.findByPk(req.params.id);
    if (!testPlan) {
      res.status(404).json({ message: 'Test plan not found' });
    } else {
      res.status(200).json(testPlan);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 更新测试计划信息
 * @param {Object} req - Express 请求对象（包含 params.id 和 body）
 * @param {Object} res - Express 响应对象
 */
exports.updateTestPlan = async (req, res) => {
  try {
    // 根据 ID 查询测试计划
    const testPlan = await TestPlan.findByPk(req.params.id);
    if (!testPlan) {
      res.status(404).json({ message: 'Test plan not found' });
    } else {
      // 将 testTaskIds 或 testCaseIds 数组转换为 JSON 字符串
      const data = { ...req.body };
      if (data.testTaskIds && Array.isArray(data.testTaskIds)) {
        data.testTaskIds = JSON.stringify(data.testTaskIds);
      }
      if (data.testCaseIds && Array.isArray(data.testCaseIds)) {
        data.testCaseIds = JSON.stringify(data.testCaseIds);
      }
      
      // 更新测试计划信息
      await testPlan.update(data);
      
      // 更新调度器
      schedulerService.updateTestPlan(testPlan);
      
      res.status(200).json(testPlan);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 删除测试计划
 * @param {Object} req - Express 请求对象（包含 params.id）
 * @param {Object} res - Express 响应对象
 */
exports.deleteTestPlan = async (req, res) => {
  try {
    // 根据 ID 查询测试计划
    const testPlan = await TestPlan.findByPk(req.params.id);
    if (!testPlan) {
      res.status(404).json({ message: 'Test plan not found' });
    } else {
      // 从调度器中移除
      schedulerService.cancelTestPlan(testPlan.id);
      
      // 删除测试计划
      await testPlan.destroy();
      res.status(204).json();
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};