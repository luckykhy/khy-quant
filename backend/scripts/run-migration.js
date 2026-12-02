/**
 * 执行数据库迁移脚本
 * 用法: node run-migration.js <migration-file-name>
 */

const path = require('path');
const { Sequelize } = require('sequelize');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

// 数据库配置
const sequelize = new Sequelize(
  process.env.DB_NAME || 'khy_quant',
  process.env.DB_USER || 'postgres',
  process.env.DB_PASSWORD || 'postgres',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: false
  }
);

async function runMigration() {
  try {
    // 获取迁移文件名
    const migrationFile = process.argv[2] || 'fix-instruments-name-nullable';
    const migrationPath = path.join(__dirname, 'migrations', `${migrationFile}.js`);
    
    console.log(`📦 加载迁移文件: ${migrationFile}`);
    const migration = require(migrationPath);
    
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('✅ 数据库连接成功');
    
    // 执行迁移
    console.log('🚀 开始执行迁移...');
    await migration.up(sequelize.getQueryInterface(), Sequelize);
    
    console.log('✅ 迁移执行成功！');
    process.exit(0);
  } catch (error) {
    console.error('❌ 迁移执行失败:', error);
    process.exit(1);
  }
}

runMigration();
