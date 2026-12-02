/**
 * 检查数据库中的标的数量和名称情况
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

async function checkInstruments() {
  try {
    console.log('🔍 正在连接数据库...');
    await sequelize.authenticate();
    console.log('✅ 数据库连接成功\n');

    // 查询总数
    const [totalResult] = await sequelize.query(
      'SELECT COUNT(*) as count FROM instruments WHERE status = \'active\''
    );
    const total = parseInt(totalResult[0].count);
    console.log(`📊 数据库中活跃标的总数: ${total}\n`);

    // 按类型统计
    const [typeStats] = await sequelize.query(
      'SELECT type, COUNT(*) as count FROM instruments WHERE status = \'active\' GROUP BY type ORDER BY count DESC'
    );
    console.log('📈 按类型统计:');
    typeStats.forEach(row => {
      console.log(`  - ${row.type}: ${row.count} 个`);
    });
    console.log('');

    // 检查名称缺失情况
    const [nullNameResult] = await sequelize.query(
      'SELECT COUNT(*) as count FROM instruments WHERE status = \'active\' AND (name IS NULL OR name = \'\')'
    );
    const nullNameCount = parseInt(nullNameResult[0].count);
    console.log(`⚠️  名称缺失的标的数量: ${nullNameCount}\n`);

    // 显示前20个标的样本
    const [samples] = await sequelize.query(
      'SELECT symbol, name, type, market FROM instruments WHERE status = \'active\' ORDER BY updated_at DESC LIMIT 20'
    );
    console.log('📋 最近更新的20个标的样本:');
    samples.forEach((row, index) => {
      const nameDisplay = row.name || '【名称缺失】';
      console.log(`  ${index + 1}. ${row.symbol} - ${nameDisplay} (${row.type}, ${row.market || 'N/A'})`);
    });
    console.log('');

    // 检查名称缺失的样本
    if (nullNameCount > 0) {
      const [nullSamples] = await sequelize.query(
        'SELECT symbol, type, market FROM instruments WHERE status = \'active\' AND (name IS NULL OR name = \'\') LIMIT 10'
      );
      console.log('⚠️  名称缺失的标的样本:');
      nullSamples.forEach((row, index) => {
        console.log(`  ${index + 1}. ${row.symbol} (${row.type}, ${row.market || 'N/A'})`);
      });
    }

    await sequelize.close();
    console.log('\n✅ 检查完成');
  } catch (error) {
    console.error('❌ 检查失败:', error.message);
    process.exit(1);
  }
}

checkInstruments();
