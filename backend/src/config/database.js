const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// 调试输出数据库配置
console.log('数据库配置：');
console.log('  DB_TYPE:', process.env.DB_TYPE || 'postgres');

let sequelize;

if (process.env.DB_TYPE === 'sqlite') {
  // 使用SQLite数据库
  const dbPath = process.env.DB_PATH || './database.sqlite';
  console.log('  使用SQLite数据库:', dbPath);
  
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: dbPath,
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    define: {
      timestamps: true,
      underscored: true
    }
  });
} else {
  // 使用PostgreSQL数据库
  console.log('  DB_HOST:', process.env.DB_HOST);
  console.log('  DB_PORT:', process.env.DB_PORT);
  console.log('  DB_NAME:', process.env.DB_NAME);
  console.log('  DB_USER:', process.env.DB_USER);
  console.log('  DB_PASSWORD 是否设置:', !!process.env.DB_PASSWORD);
  
  sequelize = new Sequelize(
    process.env.DB_NAME || 'quant_trading',
    process.env.DB_USER || 'postgres',
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      dialect: 'postgres',
      dialectOptions: {
        charset: 'utf8mb4',
        // 🔥 修复: 强制使用UTF-8编码
        client_encoding: 'UTF8'
      },
      logging: process.env.NODE_ENV === 'development' ? console.log : false,
      pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
      },
      define: {
        timestamps: true,
        underscored: true,
        // 🔥 修复: 确保所有表使用UTF-8编码
        charset: 'utf8mb4',
        collate: 'utf8mb4_unicode_ci'
      }
    }
  );
}

console.log('');

module.exports = { sequelize };
