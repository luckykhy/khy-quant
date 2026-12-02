/**
 * 快速测试缓存功能
 * 简单验证数据是否正确保存和读取
 */

const axios = require('axios');
const { KlineCache } = require('../src/models');

const BASE_URL = 'http://localhost:3000';
const TEST_SYMBOL = 'sh000300';

async function quickTest() {
  console.log('🚀 快速测试缓存功能\n');
  
  try {
    // 1. 检查当前缓存状态
    console.log('步骤1: 检查当前缓存状态');
    console.log('-'.repeat(50));
    
    const cacheCount = await KlineCache.count({
      where: { symbol: TEST_SYMBOL }
    });
    
    console.log(`数据库中 ${TEST_SYMBOL} 的缓存记录: ${cacheCount} 条`);
    
    if (cacheCount > 0) {
      const latest = await KlineCache.findOne({
        where: { symbol: TEST_SYMBOL },
        order: [['trade_date', 'DESC']],
        attributes: ['trade_date', 'close', 'data_source']
      });
      
      console.log(`最新缓存日期: ${latest.trade_date}`);
      console.log(`最新收盘价: ${latest.close}`);
      console.log(`数据源: ${latest.data_source}`);
    }
    
    // 2. 请求API
    console.log('\n步骤2: 请求API获取数据');
    console.log('-'.repeat(50));
    
    const startTime = Date.now();
    const url = `${BASE_URL}/api/comprehensive-data/kline?symbol=${TEST_SYMBOL}&startDate=2005-04-08&period=daily`;
    
    console.log(`请求: ${url}`);
    
    const response = await axios.get(url, { timeout: 60000 });
    const data = response.data;
    
    const responseTime = Date.now() - startTime;
    
    console.log(`\n响应时间: ${responseTime}ms`);
    console.log(`数据源: ${data.source}`);
    console.log(`数据质量: ${data.dataQuality}`);
    console.log(`K线条数: ${data.kline?.length || 0}`);
    
    if (data.kline && data.kline.length > 0) {
      console.log(`最早日期: ${data.kline[0].time}`);
      console.log(`最新日期: ${data.kline[data.kline.length - 1].time}`);
    }
    
    if (data.cacheInfo) {
      console.log(`\n缓存信息:`);
      console.log(`  来自缓存: ${data.cacheInfo.fromCache ? '是' : '否'}`);
      if (data.cacheInfo.cachedCount) {
        console.log(`  缓存数据: ${data.cacheInfo.cachedCount} 条`);
      }
      if (data.cacheInfo.incrementalCount) {
        console.log(`  增量数据: ${data.cacheInfo.incrementalCount} 条`);
      }
    }
    
    // 3. 再次检查缓存状态
    console.log('\n步骤3: 检查更新后的缓存状态');
    console.log('-'.repeat(50));
    
    await new Promise(resolve => setTimeout(resolve, 2000)); // 等待2秒
    
    const newCacheCount = await KlineCache.count({
      where: { symbol: TEST_SYMBOL }
    });
    
    console.log(`数据库中 ${TEST_SYMBOL} 的缓存记录: ${newCacheCount} 条`);
    
    if (newCacheCount > cacheCount) {
      console.log(`✅ 新增了 ${newCacheCount - cacheCount} 条缓存记录`);
    } else if (newCacheCount === cacheCount && cacheCount > 0) {
      console.log(`✅ 使用了现有缓存`);
    } else {
      console.log(`⚠️  缓存未更新`);
    }
    
    // 4. 总结
    console.log('\n' + '='.repeat(50));
    console.log('测试总结');
    console.log('='.repeat(50));
    
    if (newCacheCount > 0) {
      console.log('✅ 缓存功能正常工作');
      console.log(`   - 数据库有 ${newCacheCount} 条缓存记录`);
      console.log(`   - API响应时间: ${responseTime}ms`);
      console.log(`   - 数据源: ${data.source}`);
    } else {
      console.log('⚠️  缓存功能可能有问题');
      console.log('   - 数据库中没有缓存记录');
      console.log('   - 请检查后端日志');
    }
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    if (error.response) {
      console.error(`状态码: ${error.response.status}`);
      console.error(`错误: ${error.response.data?.message || error.response.statusText}`);
    }
  }
}

quickTest().then(() => {
  console.log('\n✅ 测试完成');
  process.exit(0);
}).catch(error => {
  console.error('\n❌ 异常:', error);
  process.exit(1);
});
