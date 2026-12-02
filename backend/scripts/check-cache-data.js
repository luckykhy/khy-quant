/**
 * 检查数据库中的K线缓存数据
 */

const { KlineCache } = require('../src/models');
const { Op } = require('sequelize');

async function checkCacheData() {
  console.log('📊 检查K线缓存数据\n');
  
  try {
    // 1. 统计总记录数
    const totalCount = await KlineCache.count();
    console.log(`总缓存记录数: ${totalCount}`);
    
    if (totalCount === 0) {
      console.log('\n⚠️  数据库中没有缓存数据');
      return;
    }
    
    // 2. 按标的统计
    console.log('\n按标的统计:');
    console.log('-'.repeat(60));
    
    const symbols = await KlineCache.findAll({
      attributes: [
        'symbol',
        [KlineCache.sequelize.fn('COUNT', '*'), 'count'],
        [KlineCache.sequelize.fn('MIN', KlineCache.sequelize.col('trade_date')), 'earliest'],
        [KlineCache.sequelize.fn('MAX', KlineCache.sequelize.col('trade_date')), 'latest'],
        'data_source'
      ],
      group: ['symbol', 'data_source'],
      order: [['symbol', 'ASC']],
      raw: true
    });
    
    for (const item of symbols) {
      console.log(`\n标的: ${item.symbol}`);
      console.log(`  记录数: ${item.count}`);
      console.log(`  最早日期: ${item.earliest}`);
      console.log(`  最新日期: ${item.latest}`);
      console.log(`  数据源: ${item.data_source || '未知'}`);
      
      // 计算时间跨度
      const start = new Date(item.earliest);
      const end = new Date(item.latest);
      const days = Math.floor((end - start) / (1000 * 60 * 60 * 24));
      console.log(`  时间跨度: ${days} 天`);
    }
    
    // 3. 检查沪深300的详细数据
    console.log('\n' + '='.repeat(60));
    console.log('沪深300 (sh000300) 详细信息:');
    console.log('='.repeat(60));
    
    const hs300Count = await KlineCache.count({
      where: { symbol: 'sh000300' }
    });
    
    if (hs300Count > 0) {
      console.log(`\n总记录数: ${hs300Count}`);
      
      // 最早的10条记录
      const earliest = await KlineCache.findAll({
        where: { symbol: 'sh000300' },
        order: [['trade_date', 'ASC']],
        limit: 10,
        raw: true
      });
      
      console.log('\n最早的10条记录:');
      earliest.forEach((item, index) => {
        console.log(`  ${index + 1}. ${item.trade_date}: 开=${item.open}, 高=${item.high}, 低=${item.low}, 收=${item.close}`);
      });
      
      // 最新的10条记录
      const latest = await KlineCache.findAll({
        where: { symbol: 'sh000300' },
        order: [['trade_date', 'DESC']],
        limit: 10,
        raw: true
      });
      
      console.log('\n最新的10条记录:');
      latest.forEach((item, index) => {
        console.log(`  ${index + 1}. ${item.trade_date}: 开=${item.open}, 高=${item.high}, 低=${item.low}, 收=${item.close}`);
      });
      
      // 检查是否有从2005年开始的数据
      const from2005 = await KlineCache.count({
        where: {
          symbol: 'sh000300',
          trade_date: {
            [Op.gte]: '2005-01-01'
          }
        }
      });
      
      console.log(`\n从2005年开始的记录数: ${from2005}`);
      
      if (from2005 === hs300Count) {
        console.log('✅ 所有数据都是从2005年开始的');
      } else {
        console.log(`⚠️  有 ${hs300Count - from2005} 条记录早于2005年`);
      }
      
    } else {
      console.log('\n⚠️  没有找到沪深300的缓存数据');
    }
    
    // 4. 按数据源统计
    console.log('\n' + '='.repeat(60));
    console.log('按数据源统计:');
    console.log('='.repeat(60));
    
    const sources = await KlineCache.findAll({
      attributes: [
        'data_source',
        [KlineCache.sequelize.fn('COUNT', '*'), 'count']
      ],
      group: ['data_source'],
      order: [[KlineCache.sequelize.fn('COUNT', '*'), 'DESC']],
      raw: true
    });
    
    for (const item of sources) {
      console.log(`${item.data_source || '未知'}: ${item.count} 条`);
    }
    
  } catch (error) {
    console.error('❌ 检查失败:', error.message);
    console.error(error.stack);
  }
}

checkCacheData().then(() => {
  console.log('\n✅ 检查完成');
  process.exit(0);
}).catch(error => {
  console.error('\n❌ 异常:', error);
  process.exit(1);
});
