const mysql = require('mysql2/promise');

async function addEnvironmentIdToTestReports() {
  let connection;
  try {
    // 连接数据库
    connection = await mysql.createConnection({
      host: '10.15.145.218',
      user: 'bittap_apiauto',
      password: 'X0rJS4xGqWEftDQKlJouG87A',
      database: 'bittap_apiauto'
    });

    console.log('数据库连接成功');

    // 执行 SQL 语句添加字段
    const sql = `
      ALTER TABLE test_reports
      ADD COLUMN environmentId INT NULL,
      ADD CONSTRAINT fk_test_report_environment
        FOREIGN KEY (environmentId) REFERENCES environments(id) ON DELETE SET NULL;
    `;

    await connection.execute(sql);
    console.log('成功为 test_reports 表添加 environmentId 字段和外键约束');

  } catch (error) {
    console.error('执行失败:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('数据库连接已关闭');
    }
  }
}

// 执行函数
addEnvironmentIdToTestReports();
