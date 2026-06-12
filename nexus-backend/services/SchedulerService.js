const cron = require('node-cron');
const { TestPlan, Environment, SignerConfig, LarkConfig, TestTask, TestCase, ApiInterface, TestReport } = require('../models');
const APIClient = require('./APIClient');
const LarkNotifier = require('./LarkNotifier');
const { createLogger } = require('../utils/logger');

// 创建调度器日志器
const schedulerLogger = createLogger('scheduler', {
  level: process.env.LOG_LEVEL || 'INFO',
  console: true,
  file: true
});

/**
 * 定时任务调度器服务
 * 用于管理测试计划的定时执行
 */
class SchedulerService {
  constructor() {
    this.scheduledJobs = new Map();
  }

  /**
   * 初始化调度器
   * 加载所有启用的测试计划并创建定时任务
   */
  async init() {
    try {
      schedulerLogger.info('初始化定时任务调度器...');
      
      const testPlans = await TestPlan.findAll({
        where: { status: 'active' }
      });

      schedulerLogger.info(`找到 ${testPlans.length} 个启用的测试计划`);

      for (const plan of testPlans) {
        if (plan.cronExpression) {
          this.scheduleTestPlan(plan);
        }
      }

      schedulerLogger.info('定时任务调度器初始化完成');
    } catch (error) {
      schedulerLogger.error('初始化失败:', error);
    }
  }

  /**
   * 为测试计划创建定时任务
   * @param {Object} testPlan - 测试计划对象
   */
  scheduleTestPlan(testPlan) {
    try {
      if (testPlan.status !== 'active') {
        schedulerLogger.info(`测试计划 ${testPlan.id} 状态为 ${testPlan.status}，跳过定时任务创建`);
        return;
      }

      if (!testPlan.cronExpression) {
        schedulerLogger.info(`测试计划 ${testPlan.id} 没有配置 Cron 表达式，跳过`);
        return;
      }

      if (!cron.validate(testPlan.cronExpression)) {
        schedulerLogger.error(`测试计划 ${testPlan.id} 的 Cron 表达式无效: ${testPlan.cronExpression}`);
        return;
      }

      if (this.scheduledJobs.has(testPlan.id)) {
        this.cancelTestPlan(testPlan.id);
      }

      const job = cron.schedule(testPlan.cronExpression, async () => {
        schedulerLogger.info(`开始执行测试计划: ${testPlan.name} (ID: ${testPlan.id})`);
        try {
          await this.executeTestPlan(testPlan.id);
          schedulerLogger.info(`测试计划执行完成: ${testPlan.name} (ID: ${testPlan.id})`);
        } catch (error) {
          schedulerLogger.error(`测试计划执行失败: ${testPlan.name} (ID: ${testPlan.id})`, error);
        }
      }, {
        scheduled: true,
        timezone: "Asia/Shanghai"
      });

      this.scheduledJobs.set(testPlan.id, job);
      schedulerLogger.info(`已为测试计划 ${testPlan.id} 创建定时任务: ${testPlan.cronExpression}`);
    } catch (error) {
      schedulerLogger.error(`创建定时任务失败:`, error);
    }
  }

  /**
   * 取消测试计划的定时任务
   * @param {number} testPlanId - 测试计划 ID
   */
  cancelTestPlan(testPlanId) {
    if (this.scheduledJobs.has(testPlanId)) {
      const job = this.scheduledJobs.get(testPlanId);
      job.stop();
      this.scheduledJobs.delete(testPlanId);
      schedulerLogger.info(`已取消测试计划 ${testPlanId} 的定时任务`);
    }
  }

  /**
   * 更新测试计划的定时任务
   * @param {Object} testPlan - 测试计划对象
   */
  updateTestPlan(testPlan) {
    this.cancelTestPlan(testPlan.id);
    if (testPlan.status === 'active' && testPlan.cronExpression) {
      this.scheduleTestPlan(testPlan);
    }
  }

  /**
   * 执行测试计划
   * @param {number} testPlanId - 测试计划 ID
   */
  async executeTestPlan(testPlanId) {
    const startTime = new Date();
    
    try {
      const testPlan = await TestPlan.findByPk(testPlanId);
      if (!testPlan) {
        throw new Error('Test plan not found');
      }

      const testTaskIds = typeof testPlan.testTaskIds === 'string' 
        ? JSON.parse(testPlan.testTaskIds) 
        : (testPlan.testTaskIds || []);

      if (testTaskIds.length === 0) {
        schedulerLogger.info(`测试计划 ${testPlanId} 没有关联的测试任务`);
        return;
      }

      const environment = testPlan.environmentId 
        ? await Environment.findByPk(testPlan.environmentId)
        : await Environment.findOne({ limit: 1 });

      if (!environment) {
        throw new Error('No environment configured');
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

        // 构建依赖关系图
        const dependencyGraph = {};
        const testCaseMap = new Map();
        
        // 收集测试用例信息和依赖关系
        for (const caseId of testCaseIds) {
          const testCase = await TestCase.findByPk(caseId);
          if (testCase) {
            testCaseMap.set(caseId, testCase);
            if (testCase.enableChain && testCase.sourceTestCaseId) {
              dependencyGraph[caseId] = testCase.sourceTestCaseId;
            }
          }
        }
        
        // 拓扑排序确定执行顺序
        let sortedCaseIds = testCaseIds;
        try {
          sortedCaseIds = this.topologicalSort(testCaseIds, dependencyGraph);
          schedulerLogger.info('[定时任务] 拓扑排序完成', {
            taskId: taskId,
            originalOrder: testCaseIds,
            sortedOrder: sortedCaseIds
          });
        } catch (error) {
          schedulerLogger.error('[定时任务] 拓扑排序失败，使用原始顺序', {
            taskId: taskId,
            error: error.message
          });
        }

        // 缓存执行结果
        const executionResults = new Map();

        for (const caseId of sortedCaseIds) {
          totalCases++;
          const testCase = testCaseMap.get(caseId);
          if (!testCase) continue;

          const apiInterface = await ApiInterface.findByPk(testCase.apiId);
          if (!apiInterface) continue;

          try {
            const method = testCase.method || apiInterface.method;
            let requestParams = typeof testCase.requestParams === 'string' 
              ? JSON.parse(testCase.requestParams) 
              : (testCase.requestParams || {});

            // 处理字段映射（接口联动）
            if (testCase.enableChain && testCase.sourceTestCaseId) {
              const sourceResult = executionResults.get(testCase.sourceTestCaseId);
              if (sourceResult && sourceResult.apiResponse) {
                schedulerLogger.info('[定时任务] 启用了接口联动，使用前置用例结果', {
                  testPlanId: testPlanId,
                  testCaseId: caseId,
                  sourceTestCaseId: testCase.sourceTestCaseId
                });
                
                // 提取字段映射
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
                      const value = this.extractJsonValue(sourceResult.apiResponse, sourceField);
                      variables[targetParam] = value;
                      schedulerLogger.debug('[定时任务] 提取变量', {
                        testCaseId: caseId,
                        sourceField,
                        targetParam,
                        value: typeof value === 'object' ? JSON.stringify(value) : value
                      });
                    }
                  }
                  
                  // 替换请求参数中的变量
                  requestParams = this.replaceVariablesInParams(requestParams, variables);
                  schedulerLogger.debug('[定时任务] 变量替换完成', {
                    testCaseId: caseId,
                    originalParams: JSON.stringify(requestParams),
                    processedParams: JSON.stringify(requestParams),
                    variables
                  });
                }
              } else {
                schedulerLogger.warn('[定时任务] 前置用例未执行或无结果', {
                  testPlanId: testPlanId,
                  testCaseId: caseId,
                  sourceTestCaseId: testCase.sourceTestCaseId
                });
              }
            }

            schedulerLogger.info('[定时任务] 开始发送请求', {
              testPlanId: testPlanId,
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
            
            schedulerLogger.debug('[定时任务] 请求详细参数', {
              testPlanId: testPlanId,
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

            const apiResponse = response.data;
            const statusCode = response.status || 200;
            
            schedulerLogger.info('[定时任务] 请求成功', {
              testPlanId: testPlanId,
              testCaseId: caseId,
              method,
              uri: apiInterface.path,
              statusCode,
              responseTime: Date.now()
            });

            // 缓存执行结果
            executionResults.set(caseId, {
              apiResponse: apiResponse,
              statusCode: statusCode,
              status: 'pass'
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
                  actualValue = this.extractJsonValue(apiResponse, assertion.field);
                  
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

            const allValid = assertionResults.every(result => result.valid);
            
            await testCase.update({ status: allValid ? 'pass' : 'fail' });
            
            if (allValid) {
              passedCases++;
            } else {
              failedCases++;
            }

            const resultItem = {
              taskId: taskId,
              taskName: testTask.name,
              caseId: caseId,
              caseName: testCase.name,
              uri: apiInterface.path,
              method: method,
              status: allValid ? 'pass' : 'fail',
              assertionResults: assertionResults
            };
            if (!allValid) {
              resultItem.apiResponse = apiResponse;
            }
            results.push(resultItem);

          } catch (error) {
            schedulerLogger.error('[定时任务] 请求失败', {
              testPlanId: testPlanId,
              testCaseId: caseId,
              testCaseName: testCase.name,
              method,
              uri: apiInterface.path,
              error: error.message,
              responseData: error.response?.data
            });
            failedCases++;
            results.push({
              taskId: taskId,
              taskName: testTask.name,
              caseId: caseId,
              caseName: testCase.name,
              status: 'fail',
              error: error.message
            });
          }
        }
      }

      const endTime = new Date();
      
      schedulerLogger.info(`测试计划 ${testPlan.name} 执行完成: 总计 ${totalCases} 个用例，通过 ${passedCases} 个，失败 ${failedCases} 个`);

      // 创建测试报告
      let testReportId = null;
      try {
        const testReport = await TestReport.create({
          testPlanId: testPlan.id,
          environmentId: environment.id,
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
        testReportId = testReport.id;
        schedulerLogger.info(`测试报告已创建: ID ${testReport.id}`);
      } catch (error) {
        schedulerLogger.error(`创建测试报告失败:`, error);
      }

      // 发送飞书通知（独立于报告创建，即使报告创建失败也发送）
      if (testPlan.larkConfigId) {
        schedulerLogger.info(`开始发送飞书通知，测试计划 ID: ${testPlan.id}，飞书配置 ID: ${testPlan.larkConfigId}`);
        try {
          const larkConfig = await LarkConfig.findByPk(testPlan.larkConfigId);
          if (!larkConfig) {
            schedulerLogger.warn(`飞书配置不存在: ID ${testPlan.larkConfigId}`);
          } else {
            schedulerLogger.info(`找到飞书配置: ID ${larkConfig.id}，名称: ${larkConfig.name}，启用状态: ${larkConfig.enabled}`);
            
            if (!larkConfig.enabled) {
              schedulerLogger.info(`飞书配置已禁用，跳过消息发送`);
            } else if (!larkConfig.webhookUrl) {
              schedulerLogger.warn(`飞书配置缺少 Webhook 地址`);
            } else {
              schedulerLogger.info(`飞书 Webhook 地址: ${larkConfig.webhookUrl.substring(0, 50)}...`);
              
              // 从环境变量获取报告地址，默认为空字符串
              const reportUrl = process.env.REPORT_URL || '';
              schedulerLogger.info(`报告地址: ${reportUrl || '未配置'}`);
              
              const larkNotifier = new LarkNotifier(larkConfig.webhookUrl, reportUrl);
              
              // 准备失败测试列表
              const failedTests = results.filter(result => result.status === 'fail').map(result => ({
                name: result.caseName,
                info: result.error || '断言失败',
                assertion: result.assertionResults ? result.assertionResults.map(ar => `${ar.field}: ${ar.actualValue} != ${ar.expectedValue}`).join(', ') : '无断言结果'
              }));
              
              schedulerLogger.info(`准备发送飞书报告: 测试总数 ${totalCases}，通过 ${passedCases}，失败 ${failedCases.length}`);
              
              await larkNotifier.sendReport(
                '定时测试',
                totalCases,
                passedCases,
                failedTests
              );
              
              schedulerLogger.info(`飞书消息发送成功`);
            }
          }
        } catch (error) {
          schedulerLogger.error(`发送飞书消息失败:`, error);
          schedulerLogger.error(`错误详情: ${error.message}`);
          if (error.response) {
            schedulerLogger.error(`响应状态: ${error.response.status}`);
            schedulerLogger.error(`响应数据: ${JSON.stringify(error.response.data)}`);
          }
        }
      } else {
        schedulerLogger.info(`测试计划未配置飞书配置，跳过消息发送`);
      }

      return {
        testPlanId: testPlan.id,
        testPlanName: testPlan.name,
        totalCases: totalCases,
        passedCases: passedCases,
        failedCases: failedCases,
        results: results,
        executionTime: new Date().toISOString(),
        startTime: startTime,
        endTime: endTime
      };

    } catch (error) {
      schedulerLogger.error(`执行测试计划失败:`, error);
      throw error;
    }
  }

  /**
   * 从 JSON 对象中提取指定路径的值
   * @param {Object} obj - JSON 对象
   * @param {string} path - 路径（如 data.msg 或 data.assets[0].coin）
   * @returns {any} 提取的值
   */
  extractJsonValue(obj, path) {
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
  replaceVariablesInParams(requestParams, variables) {
    if (!requestParams || typeof requestParams !== 'object') {
      return requestParams;
    }

    // 处理数组
    if (Array.isArray(requestParams)) {
      return requestParams.map(item => this.replaceVariablesInParams(item, variables));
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
        result[key] = this.replaceVariablesInParams(value, variables);
      } else {
        result[key] = value;
      }
    }

    return result;
  }

  /**
   * 拓扑排序
   * @param {Array} nodes - 节点列表
   * @param {Object} dependencies - 依赖关系图
   * @returns {Array} 排序后的节点列表
   */
  topologicalSort(nodes, dependencies) {
    const visited = new Set();
    const temp = new Set();
    const result = [];
    
    // 检测循环依赖的辅助函数
    function visit(node) {
      if (temp.has(node)) {
        throw new Error(`循环依赖检测到: ${node}`);
      }
      
      if (!visited.has(node)) {
        temp.add(node);
        
        // 访问依赖的节点
        const dep = dependencies[node];
        if (dep && nodes.includes(dep)) {
          visit(dep);
        }
        
        temp.delete(node);
        visited.add(node);
        result.push(node);
      }
    }
    
    // 对每个节点执行访问
    for (const node of nodes) {
      if (!visited.has(node)) {
        visit(node);
      }
    }
    
    return result;
  }

  /**
   * 获取所有已调度的任务
   * @returns {Array} 已调度的任务列表
   */
  getScheduledJobs() {
    return Array.from(this.scheduledJobs.keys());
  }

  /**
   * 停止所有定时任务
   */
  stopAll() {
    for (const [id, job] of this.scheduledJobs) {
      job.stop();
      schedulerLogger.info(`已停止测试计划 ${id} 的定时任务`);
    }
    this.scheduledJobs.clear();
    schedulerLogger.info('已停止所有定时任务');
  }
}

module.exports = new SchedulerService();