/**
 * 检查数据库连接
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

console.log('════════════════════════════════════════════════════════════');
console.log('检查数据库连接');
console.log('════════════════════════════════════════════════════════════\n');

console.log('[1] 环境变量检查');
console.log('─'.repeat(60));
console.log('DB_TYPE:', process.env.DB_TYPE || 'postgres (默认)');
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_PORT:', process.env.DB_PORT);
console.log('DB_NAME:', process.env.DB_NAME);
console.log('DB_USER:', process.env.DB_USER);
console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '***已设置***' : '未设置');
console.log('');

console.log('[2] 测试数据库连接');
console.log('─'.repeat(60));

const { sequelize } = require('../src/config/database');

async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('✅ 数据库连接成功');
    
    // 测试查询
    const [results] = await sequelize.query('SELECT NOW() as current_time');
    console.log('✅ 数据库查询成功');
    console.log('   当前时间:', results[0].current_time);
    
    await sequelize.close();
    console.log('✅ 数据库连接已关闭');
    
  } catch (error) {
    console.error('❌ 数据库连接失败:', error.message);
    console.error('   详细错误:', error);
    process.exit(1);
  }
}

testConnection();
