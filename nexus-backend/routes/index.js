// 导入 Express 和创建路由对象
const express = require('express');
const router = express.Router();

// 导入各个控制器模块
const EnvironmentController = require('../controllers/EnvironmentController'); // 环境配置控制器
const ApiController = require('../controllers/ApiController');              // API 接口控制器
const ApiInterfaceController = require('../controllers/ApiInterfaceController'); // API 接口文档控制器
const TestCaseController = require('../controllers/TestCaseController');     // 测试用例控制器
const TestTaskController = require('../controllers/TestTaskController');     // 测试任务控制器
const TestPlanController = require('../controllers/TestPlanController');     // 测试计划控制器
const TestReportController = require('../controllers/TestReportController'); // 测试报告控制器
const SignerConfigController = require('../controllers/SignerConfigController'); // 签名配置控制器
const LarkConfigController = require('../controllers/LarkConfigController');     // 飞书消息配置控制器
const LogController = require('../controllers/LogController'); // 日志管理控制器
const TagConfigController = require('../controllers/TagConfigController'); // 标签配置控制器
const CategoryConfigController = require('../controllers/CategoryConfigController'); // 分类配置控制器

// ==================== 环境配置路由 ====================
// 创建环境配置
router.post('/environments', EnvironmentController.createEnvironment);
// 获取所有环境配置（支持分页）
router.get('/environments', EnvironmentController.getAllEnvironments);
// 获取指定环境配置的详细信息
router.get('/environments/:id', EnvironmentController.getEnvironment);
// 更新环境配置
router.put('/environments/:id', EnvironmentController.updateEnvironment);
// 删除环境配置
router.delete('/environments/:id', EnvironmentController.deleteEnvironment);

// ==================== API 接口路由 ====================
// 创建 API 接口
router.post('/apis', ApiController.createApi);
// 获取所有 API 接口（支持分页和搜索）
router.get('/apis', ApiController.getAllApis);
// 获取指定 API 接口的详细信息
router.get('/apis/:id', ApiController.getApi);
// 更新 API 接口信息
router.put('/apis/:id', ApiController.updateApi);
// 删除 API 接口
router.delete('/apis/:id', ApiController.deleteApi);

// ==================== API 接口文档路由（Swagger 导入）====================
// 创建 API 接口文档
router.post('/api-interfaces', ApiInterfaceController.createApiInterface);
// 获取所有 API 接口文档（支持分页和搜索）
router.get('/api-interfaces', ApiInterfaceController.getAllApiInterfaces);
// 获取统计信息（必须在 /:id 之前）
router.get('/api-interfaces/statistics', ApiInterfaceController.getStatistics);
// 获取单个 API 接口文档
router.get('/api-interfaces/:id', ApiInterfaceController.getApiInterface);
// 更新 API 接口文档
router.put('/api-interfaces/:id', ApiInterfaceController.updateApiInterface);
// 删除 API 接口文档
router.delete('/api-interfaces/:id', ApiInterfaceController.deleteApiInterface);
// 批量导入 API 接口
router.post('/api-interfaces/batch-import', ApiInterfaceController.batchImportApiInterfaces);
// 从 Swagger URL 导入
router.post('/api-interfaces/import-from-url', ApiInterfaceController.importFromSwaggerUrl);
// 转换为测试用例
router.post('/api-interfaces/:id/convert-to-testcase', ApiInterfaceController.convertToTestCase);
// 批量转换为测试用例
router.post('/api-interfaces/batch-convert-to-testcase', ApiInterfaceController.batchConvertToTestCase);

// ==================== 测试用例路由 ====================
// 创建测试用例
router.post('/test-cases', TestCaseController.createTestCase);
// 获取所有测试用例（支持分页和搜索）
router.get('/test-cases', TestCaseController.getTestCases);
// 获取指定测试用例的详细信息
router.get('/test-cases/:id', TestCaseController.getTestCase);
// 更新测试用例信息
router.put('/test-cases/:id', TestCaseController.updateTestCase);
// 删除测试用例
router.delete('/test-cases/:id', TestCaseController.deleteTestCase);
// 调试测试用例
router.post('/test-cases/debug', TestCaseController.debugTestCase);
// 执行单个测试用例
router.post('/test-cases/:id/execute', TestCaseController.executeTestCase);

// ==================== 测试任务路由 ====================
// 创建测试任务
router.post('/test-tasks', TestTaskController.createTestTask);
// 获取所有测试任务（支持分页和搜索）
router.get('/test-tasks', TestTaskController.getAllTestTasks);
// 获取指定测试任务的详细信息
router.get('/test-tasks/:id', TestTaskController.getTestTask);
// 更新测试任务信息
router.put('/test-tasks/:id', TestTaskController.updateTestTask);
// 删除测试任务
router.delete('/test-tasks/:id', TestTaskController.deleteTestTask);

// ==================== 测试计划路由 ====================
// 获取所有测试计划（支持分页和搜索）
router.get('/test-plans', TestPlanController.getAllTestPlans);
// 创建测试计划
router.post('/test-plans', TestPlanController.createTestPlan);
// 获取指定测试计划的详细信息
router.get('/test-plans/:id', TestPlanController.getTestPlan);
// 更新测试计划信息
router.put('/test-plans/:id', TestPlanController.updateTestPlan);
// 删除测试计划
router.delete('/test-plans/:id', TestPlanController.deleteTestPlan);
// 执行测试计划
router.post('/test-plans/:id/execute', TestPlanController.executeTestPlan);

// ==================== 测试报告路由 ====================
// 创建测试报告
router.post('/test-reports', TestReportController.createTestReport);
// 获取所有测试报告（支持分页和搜索）
router.get('/test-reports', TestReportController.getAllTestReports);
// 获取指定测试计划下的所有测试报告
router.get('/test-plans/:testPlanId/test-reports', TestReportController.getTestReports);
// 获取测试报告统计数据
router.get('/test-reports/statistics', TestReportController.getTestReportStatistics);
// 获取指定测试报告的详细信息
router.get('/test-reports/:id', TestReportController.getTestReport);
// 更新测试报告信息
router.put('/test-reports/:id', TestReportController.updateTestReport);
// 删除测试报告
router.delete('/test-reports/:id', TestReportController.deleteTestReport);

// ==================== 签名配置路由 ====================
// 获取所有签名配置（支持分页和搜索）
router.get('/signer-configs', SignerConfigController.getAllSignerConfigs);
// 获取单个签名配置
router.get('/signer-configs/:id', SignerConfigController.getSignerConfig);
// 创建签名配置
router.post('/signer-configs', SignerConfigController.createSignerConfig);
// 更新签名配置
router.put('/signer-configs/:id', SignerConfigController.updateSignerConfig);
// 删除签名配置
router.delete('/signer-configs/:id', SignerConfigController.deleteSignerConfig);

// ==================== 飞书消息配置路由 ====================
// 获取所有飞书配置（支持分页和搜索）
router.get('/lark-configs', LarkConfigController.getAllLarkConfigs);
// 获取单个飞书配置
router.get('/lark-configs/:id', LarkConfigController.getLarkConfig);
// 创建飞书配置
router.post('/lark-configs', LarkConfigController.createLarkConfig);
// 更新飞书配置
router.put('/lark-configs/:id', LarkConfigController.updateLarkConfig);
// 删除飞书配置
router.delete('/lark-configs/:id', LarkConfigController.deleteLarkConfig);
// 测试发送飞书消息
router.post('/lark-configs/test-webhook', LarkConfigController.testLarkWebhook);

// ==================== 日志管理路由 ====================
// 获取日志文件列表
router.get('/logs', LogController.getLogFiles);
// 获取日志文件内容
router.get('/logs/:filename', LogController.getLogFileContent);
// 获取日志等级
router.get('/logs/config/level', LogController.getLogLevel);
// 设置日志等级
router.put('/logs/config/level', LogController.setLogLevel);
// 搜索日志
router.get('/logs/search', LogController.searchLogs);
// 清理日志
router.delete('/logs/cleanup', LogController.cleanupLogs);

// ==================== 标签配置路由 ====================
// 获取所有标签配置
router.get('/tag-configs', TagConfigController.getAllTagConfigs);
// 获取单个标签配置
router.get('/tag-configs/:id', TagConfigController.getTagConfig);
// 创建标签配置
router.post('/tag-configs', TagConfigController.createTagConfig);
// 更新标签配置
router.put('/tag-configs/:id', TagConfigController.updateTagConfig);
// 删除标签配置
router.delete('/tag-configs/:id', TagConfigController.deleteTagConfig);

// ==================== 分类配置路由 ====================
// 获取所有分类配置
router.get('/category-configs', CategoryConfigController.getAllCategoryConfigs);
// 获取单个分类配置
router.get('/category-configs/:id', CategoryConfigController.getCategoryConfig);
// 创建分类配置
router.post('/category-configs', CategoryConfigController.createCategoryConfig);
// 更新分类配置
router.put('/category-configs/:id', CategoryConfigController.updateCategoryConfig);
// 删除分类配置
router.delete('/category-configs/:id', CategoryConfigController.deleteCategoryConfig);

// 导出路由对象
module.exports = router;
