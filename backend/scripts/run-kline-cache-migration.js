/**
 * 执行K线缓存表迁移
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const { sequelize } = require('../src/config/database');
const migration = require('./migrations/create-kline-cache-table');

async function runMigration() {
  try {
    console.log('开始执行K线缓存表迁移...');
    console.log('数据库配置:', {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER
    });
    
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('✅ 数据库连接成功');
    
    // 执行迁移
    await migration.up(sequelize.getQueryInterface());
    
    console.log('✅ K线缓存表迁移完成');
    
    // 关闭连接
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ 迁移失败:', error);
    process.exit(1);
  }
}

runMigration();
