// 导入所有模型
const Environment = require('./Environment');           // 环境配置模型
const Api = require('./Api');                           // API 接口模型
const ApiInterface = require('./ApiInterface');         // API 接口文档模型
const TestCase = require('./TestCase');                 // 测试用例模型
const TestTask = require('./TestTask');                 // 测试任务模型
const TestPlan = require('./TestPlan');                 // 测试计划模型
const TestReport = require('./TestReport');             // 测试报告模型
const SignerConfig = require('./SignerConfig');         // 签名配置模型
const LarkConfig = require('./LarkConfig');             // 飞书消息配置模型
const TagConfig = require('./TagConfig');               // 标签配置模型
const CategoryConfig = require('./CategoryConfig');       // 分类配置模型

// 定义所有关联关系（避免循环依赖）
// ApiInterface 与 TestCase 的关联
ApiInterface.hasMany(TestCase, { foreignKey: 'apiId' });
TestCase.belongsTo(ApiInterface, { foreignKey: 'apiId' });

// TestTask 与 TestCase 的关联（TestTask 可以关联多个 TestCase）
// TestTask.testCaseIds 字段存储 TestCase ID 列表

// TestPlan 与 TestReport 的关联
TestPlan.hasMany(TestReport, { foreignKey: 'testPlanId' });
TestReport.belongsTo(TestPlan, { foreignKey: 'testPlanId' });

// TestPlan 与 Environment、SignerConfig、LarkConfig 的关联
TestPlan.belongsTo(Environment, { foreignKey: 'environmentId' });
TestPlan.belongsTo(SignerConfig, { foreignKey: 'signerConfigId' });
TestPlan.belongsTo(LarkConfig, { foreignKey: 'larkConfigId' });

// 反向关联
Environment.hasMany(TestPlan, { foreignKey: 'environmentId' });
SignerConfig.hasMany(TestPlan, { foreignKey: 'signerConfigId' });
LarkConfig.hasMany(TestPlan, { foreignKey: 'larkConfigId' });

// 导出所有模型，方便其他模块使用
module.exports = {
  Environment,           // 环境配置管理
  Api,                   // API 接口管理
  ApiInterface,          // API 接口文档管理
  TestCase,              // 测试用例管理
  TestTask,              // 测试任务管理
  TestPlan,              // 测试计划管理
  TestReport,            // 测试报告管理
  SignerConfig,          // 签名配置管理
  LarkConfig,            // 飞书消息配置管理
  TagConfig,              // 标签配置管理
  CategoryConfig          // 分类配置管理
};
