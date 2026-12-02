/**
 * 诊断缓存问题：为什么缓存只有14条数据
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { KlineCache } = require('../src/models');
const { Op } = require('sequelize');

async function diagnoseCacheIssue() {
  try {
    console.log('\n════════════════════════════════════════════════════════════');
    console.log('诊断K线缓存问题');
    console.log('════════════════════════════════════════════════════════════\n');

    const symbol = 'sh000300';
    const period = 'daily';

    // 1. 检查缓存中的数据量
    console.log('[1] 检查缓存数据量');
    console.log('────────────────────────────────────────────────────────────');
    
    const totalCount = await KlineCache.count({
      where: { symbol, period }
    });
    
    console.log(`✅ 缓存中共有 ${totalCount} 条数据`);

    // 2. 检查日期范围
    console.log('\n[2] 检查日期范围');
    console.log('────────────────────────────────────────────────────────────');
    
    const oldestRecord = await KlineCache.findOne({
      where: { symbol, period },
      order: [['trade_date', 'ASC']]
    });
    
    const newestRecord = await KlineCache.findOne({
      where: { symbol, period },
      order: [['trade_date', 'DESC']]
    });
    
    if (oldestRecord && newestRecord) {
      console.log(`最早日期: ${oldestRecord.trade_date}`);
      console.log(`最新日期: ${newestRecord.trade_date}`);
      
      const daysDiff = Math.floor(
        (new Date(newestRecord.trade_date) - new Date(oldestRecord.trade_date)) / (1000 * 60 * 60 * 24)
      );
      console.log(`时间跨度: ${daysDiff} 天`);
    }

    // 3. 检查数据源
    console.log('\n[3] 检查数据源分布');
    console.log('────────────────────────────────────────────────────────────');
    
    const sources = await KlineCache.findAll({
      where: { symbol, period },
      attributes: [
        'data_source',
        [require('sequelize').fn('COUNT', '*'), 'count']
      ],
      group: ['data_source']
    });
    
    sources.forEach(s => {
      console.log(`${s.data_source}: ${s.get('count')} 条`);
    });

    // 4. 模拟前端请求的查询
    console.log('\n[4] 模拟前端请求（startDate=2005-04-08）');
    console.log('────────────────────────────────────────────────────────────');
    
    const startDate = '2005-04-08';
    const endDate = '2026-03-02';
    
    const where = {
      symbol: symbol,
      period: period,
      trade_date: {
        [Op.gte]: new Date(startDate),
        [Op.lte]: new Date(endDate)
      }
    };
    
    const klineData = await KlineCache.findAll({
      where,
      order: [['trade_date', 'ASC']],
      limit: 10000
    });
    
    console.log(`查询条件: startDate=${startDate}, endDate=${endDate}`);
    console.log(`✅ 查询结果: ${klineData.length} 条数据`);
    
    if (klineData.length > 0) {
      console.log(`   第一条: ${klineData[0].trade_date}`);
      console.log(`   最后一条: ${klineData[klineData.length - 1].trade_date}`);
    }

    // 5. 结论
    console.log('\n════════════════════════════════════════════════════════════');
    console.log('诊断结论');
    console.log('════════════════════════════════════════════════════════════');
    
    if (totalCount < 100) {
      console.log('❌ 问题：缓存数据量太少（< 100条）');
      console.log('   原因：可能是增量更新逻辑有问题，只保存了最近的数据');
      console.log('   解决：需要清除缓存，让系统重新获取完整历史数据');
    } else if (klineData.length < totalCount) {
      console.log('❌ 问题：查询结果少于缓存总量');
      console.log('   原因：日期过滤条件有问题');
    } else {
      console.log('✅ 缓存数据正常');
    }

    process.exit(0);

  } catch (error) {
    console.error('❌ 诊断失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

diagnoseCacheIssue();
