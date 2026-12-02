/**
 * 检查沪深300是否在数据库中
 */
const { Sequelize } = require('sequelize');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: 'postgres',
    logging: false
  }
);

async function checkHS300() {
  try {
    console.log('🔍 查找沪深300相关标的...\n');

    // 查询包含000300的标的
    const [results] = await sequelize.query(`
      SELECT symbol, name, type, status 
      FROM instruments 
      WHERE symbol LIKE '%000300%' 
         OR name LIKE '%沪深300%' 
         OR name LIKE '%沪深三百%'
      ORDER BY symbol
    `);

    if (results.length === 0) {
      console.log('❌ 数据库中没有找到沪深300相关标的\n');
      
      // 查看所有指数
      const [indices] = await sequelize.query(`
        SELECT symbol, name, type, status 
        FROM instruments 
        WHERE type = 'index' AND status = 'active'
        ORDER BY symbol
        LIMIT 20
      `);
      
      console.log('📊 数据库中的前20个指数:');
      indices.forEach((item, index) => {
        console.log(`  ${index + 1}. ${item.symbol} - ${item.name || '【无名称】'}`);
      });
    } else {
      console.log(`✅ 找到 ${results.length} 个相关标的:\n`);
      results.forEach((item, index) => {
        console.log(`  ${index + 1}. ${item.symbol} - ${item.name || '【无名称】'} (${item.type}, ${item.status})`);
      });
    }

    await sequelize.close();
  } catch (error) {
    console.error('❌ 查询失败:', error.message);
    process.exit(1);
  }
}

checkHS300();
