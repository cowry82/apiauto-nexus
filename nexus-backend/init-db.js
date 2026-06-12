/**
 * 数据库初始化脚本
 * 用于首次部署时同步数据库表结构
 * 使用方式：node init-db.js
 */

const sequelize = require('./config/database').app;

// 导入所有模型，确保它们被注册到 sequelize 实例
require('./models/Environment');
require('./models/Api');
require('./models/ApiInterface');
require('./models/TestCase');
require('./models/TestTask');
require('./models/TestPlan');
require('./models/TestReport');
require('./models/SignerConfig');
require('./models/LarkConfig');
require('./models/TagConfig');
require('./models/CategoryConfig');

/**
 * 初始化数据库
 * 同步所有模型结构到数据库
 */
const initDatabase = async () => {
  try {
    console.log(' 开始初始化数据库...');
    
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('✅ 数据库连接成功');
    
    // 同步数据库模型结构（自动创建/修改表结构）
    await sequelize.sync({ alter: true });
    console.log('✅ 数据库表结构同步完成');
    
    console.log('\n📊 已创建的表：');
    console.log('   - projects (项目表)');
    console.log('   - environments (环境配置表)');
    console.log('   - apis (API 接口表)');
    console.log('   - test_cases (测试用例表)');
    console.log('   - test_tasks (测试任务表)');
    console.log('   - test_plans (测试计划表)');
    console.log('   - test_reports (测试报告表)');
    console.log('   - tag_configs (标签配置表)');
    console.log('   - category_configs (分类配置表)');
    
    console.log('\n✨ 数据库初始化完成！');
    process.exit(0);
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    process.exit(1);
  }
};

// 执行初始化
initDatabase();
