/**
 * 诊断缓存读取问题
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { KlineCache } = require('../src/models');

async function diagnoseCacheRead() {
  try {
    console.log('\n════════════════════════════════════════════════════════════');
    console.log('诊断缓存读取问题');
    console.log('════════════════════════════════════════════════════════════\n');

    const symbol = 'sh000300';
    const period = 'daily';

    // 1. 检查缓存数据
    console.log('[1] 检查缓存数据');
    console.log('────────────────────────────────────────────────────────────');
    
    const latestRecord = await KlineCache.findOne({
      where: { symbol, period },
      order: [['trade_date', 'DESC']]
    });
    
    if (!latestRecord) {
      console.log('❌ 没有找到缓存数据');
      process.exit(1);
    }
    
    console.log(`✅ 找到缓存数据`);
    console.log(`   最新日期: ${latestRecord.trade_date}`);
    console.log(`   最新日期类型: ${typeof latestRecord.trade_date}`);
    console.log(`   最新日期值: ${JSON.stringify(latestRecord.trade_date)}`);

    // 2. 计算日期差
    console.log('\n[2] 计算日期差');
    console.log('────────────────────────────────────────────────────────────');
    
    const today = new Date().toISOString().split('T')[0];
    console.log(`今天: ${today}`);
    
    const cachedDate = new Date(latestRecord.trade_date);
    console.log(`缓存日期对象: ${cachedDate}`);
    console.log(`缓存日期ISO: ${cachedDate.toISOString()}`);
    
    const todayDate = new Date(today);
    console.log(`今天日期对象: ${todayDate}`);
    
    const daysGap = Math.floor((todayDate - cachedDate) / (1000 * 60 * 60 * 24));
    console.log(`日期差: ${daysGap} 天`);
    
    if (daysGap <= 1) {
      console.log('✅ 缓存是最新的（≤1天），应该直接使用');
    } else {
      console.log(`⚠️ 缓存过期（${daysGap}天），需要增量更新`);
    }

    // 3. 模拟getLatestCachedDate方法
    console.log('\n[3] 模拟getLatestCachedDate方法');
    console.log('────────────────────────────────────────────────────────────');
    
    const testRecord = await KlineCache.findOne({
      where: { symbol, period },
      order: [['trade_date', 'DESC']],
      limit: 1
    });
    
    if (testRecord) {
      const returnValue = testRecord.trade_date;
      console.log(`返回值: ${returnValue}`);
      console.log(`返回值类型: ${typeof returnValue}`);
      console.log(`返回值是Date对象: ${returnValue instanceof Date}`);
      
      // 测试日期比较
      const testToday = new Date().toISOString().split('T')[0];
      const testCachedDate = new Date(returnValue);
      const testTodayDate = new Date(testToday);
      const testDaysGap = Math.floor((testTodayDate - testCachedDate) / (1000 * 60 * 60 * 24));
      
      console.log(`\n测试日期比较:`);
      console.log(`   今天: ${testToday}`);
      console.log(`   缓存: ${testCachedDate.toISOString().split('T')[0]}`);
      console.log(`   差距: ${testDaysGap} 天`);
      console.log(`   判断: ${testDaysGap <= 1 ? '✅ 应该使用缓存' : '❌ 需要更新'}`);
    }

    console.log('\n════════════════════════════════════════════════════════════');
    process.exit(0);

  } catch (error) {
    console.error('\n❌ 诊断失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

diagnoseCacheRead();
