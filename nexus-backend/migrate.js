const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'config/.env') });

async function migrate() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '10.15.145.218',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'Admin@123',
    database: process.env.DB_NAME || 'bittap_apiauto'
  });

  try {
    console.log('正在修改 assertionType 字段...');
    await connection.execute('ALTER TABLE test_cases MODIFY COLUMN assertionType VARCHAR(50)');
    console.log('✅ 成功修改 assertionType 字段为 VARCHAR(50)');
  } catch (error) {
    console.error('❌ 修改失败:', error.message);
  } finally {
    await connection.end();
  }
}

migrate();
