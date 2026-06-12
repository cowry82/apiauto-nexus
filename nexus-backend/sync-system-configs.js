const sequelize = require('./config/database').app;
const SignerConfig = require('./models/SignerConfig');
const LarkConfig = require('./models/LarkConfig');

async function syncDatabase() {
  try {
    console.log('开始同步数据库...');
    
    // 同步签名配置表
    await SignerConfig.sync({ alter: true });
    console.log('✓ SignerConfig 表同步完成');
    
    // 同步飞书配置表
    await LarkConfig.sync({ alter: true });
    console.log('✓ LarkConfig 表同步完成');
    
    console.log('数据库同步完成！');
    process.exit(0);
  } catch (error) {
    console.error('数据库同步失败:', error);
    process.exit(1);
  }
}

syncDatabase();
