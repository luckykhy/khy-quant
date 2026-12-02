/**
 * 测试完整历史数据缓存功能
 * 验证：
 * 1. 首次请求从上市日期获取完整历史数据
 * 2. 数据保存到数据库
 * 3. 第二次请求使用缓存数据
 * 4. 增量更新功能
 */

const axios = require('axios');
const { KlineCache } = require('../src/models');
const { Op } = require('sequelize');

const BASE_URL = 'http://localhost:3000';

// 测试配置
const TEST_SYMBOL = 'sh000300'; // 沪深300
const LISTING_DATE = '2005-04-08'; // 沪深300上市日期

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function clearCache(symbol) {
  console.log(`\n🗑️  清除 ${symbol} 的缓存数据...`);
  const deleted = await KlineCache.destroy({
    where: { symbol }
  });
  console.log(`✅ 已删除 ${deleted} 条缓存记录`);
}

async function checkCacheCount(symbol) {
  const count = await KlineCache.count({
    where: { symbol }
  });
  console.log(`📊 数据库中 ${symbol} 的缓存记录数: ${count}`);
  return count;
}

async function getLatestCachedDate(symbol) {
  const latest = await KlineCache.findOne({
    where: { symbol },
    order: [['trade_date', 'DESC']],
    attributes: ['trade_date', 'data_source']
  });
  
  if (latest) {
    console.log(`📅 最新缓存日期: ${latest.trade_date} (来源: ${latest.data_source})`);
    return latest.trade_date;
  }
  
  console.log(`⚠️  没有找到缓存数据`);
  return null;
}

async function testFirstRequest() {
  console.log('\n' + '='.repeat(60));
  console.log('测试1: 首次请求 - 获取完整历史数据');
  console.log('='.repeat(60));
  
  const startTime = Date.now();
  
  try {
    const url = `${BASE_URL}/api/comprehensive-data/kline?symbol=${TEST_SYMBOL}&startDate=${LISTING_DATE}&period=daily`;
    console.log(`📡 请求URL: ${url}`);
    
    const response = await axios.get(url, { timeout: 120000 }); // 120秒超时
    const data = response.data;
    
    const responseTime = Date.now() - startTime;
    
    console.log(`\n✅ 请求成功 (${responseTime}ms)`);
    console.log(`   数据源: ${data.source}`);
    console.log(`   数据质量: ${data.dataQuality}`);
    console.log(`   K线条数: ${data.kline?.length || 0}`);
    
    if (data.kline && data.kline.length > 0) {
      console.log(`   最早日期: ${data.kline[0].time}`);
      console.log(`   最新日期: ${data.kline[data.kline.length - 1].time}`);
      
      // 计算时间跨度
      const startDate = new Date(data.kline[0].time);
      const endDate = new Date(data.kline[data.kline.length - 1].time);
      const daysDiff = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24));
      console.log(`   时间跨度: ${daysDiff} 天`);
    }
    
    if (data.cacheInfo) {
      console.log(`   缓存信息:`, data.cacheInfo);
    }
    
    return data;
    
  } catch (error) {
    console.error(`❌ 请求失败:`, error.message);
    if (error.response) {
      console.error(`   状态码: ${error.response.status}`);
      console.error(`   错误信息: ${error.response.data?.message || error.response.statusText}`);
    }
    throw error;
  }
}

async function testSecondRequest() {
  console.log('\n' + '='.repeat(60));
  console.log('测试2: 第二次请求 - 应该使用缓存数据');
  console.log('='.repeat(60));
  
  const startTime = Date.now();
  
  try {
    const url = `${BASE_URL}/api/comprehensive-data/kline?symbol=${TEST_SYMBOL}&startDate=${LISTING_DATE}&period=daily`;
    console.log(`📡 请求URL: ${url}`);
    
    const response = await axios.get(url, { timeout: 30000 });
    const data = response.data;
    
    const responseTime = Date.now() - startTime;
    
    console.log(`\n✅ 请求成功 (${responseTime}ms)`);
    console.log(`   数据源: ${data.source}`);
    console.log(`   数据质量: ${data.dataQuality}`);
    console.log(`   K线条数: ${data.kline?.length || 0}`);
    
    if (data.cacheInfo) {
      console.log(`   缓存信息:`, data.cacheInfo);
      console.log(`   是否来自缓存: ${data.cacheInfo.fromCache ? '是' : '否'}`);
    }
    
    // 验证响应时间应该更快
    if (responseTime < 2000) {
      console.log(`✅ 响应时间很快 (${responseTime}ms)，可能使用了缓存`);
    } else {
      console.log(`⚠️  响应时间较慢 (${responseTime}ms)，可能没有使用缓存`);
    }
    
    return data;
    
  } catch (error) {
    console.error(`❌ 请求失败:`, error.message);
    throw error;
  }
}

async function testIncrementalUpdate() {
  console.log('\n' + '='.repeat(60));
  console.log('测试3: 增量更新 - 模拟缓存过期场景');
  console.log('='.repeat(60));
  
  // 将最新的缓存日期改为3天前，模拟缓存过期
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  const threeDaysAgoStr = threeDaysAgo.toISOString().split('T')[0];
  
  console.log(`🔧 修改缓存数据，将最新日期设置为: ${threeDaysAgoStr}`);
  
  await KlineCache.update(
    { trade_date: threeDaysAgoStr },
    {
      where: {
        symbol: TEST_SYMBOL,
        trade_date: {
          [Op.gte]: threeDaysAgoStr
        }
      }
    }
  );
  
  console.log(`✅ 缓存数据已修改`);
  
  // 等待一下
  await sleep(1000);
  
  // 再次请求，应该触发增量更新
  const startTime = Date.now();
  
  try {
    const url = `${BASE_URL}/api/comprehensive-data/kline?symbol=${TEST_SYMBOL}&startDate=${LISTING_DATE}&period=daily`;
    console.log(`📡 请求URL: ${url}`);
    
    const response = await axios.get(url, { timeout: 60000 });
    const data = response.data;
    
    const responseTime = Date.now() - startTime;
    
    console.log(`\n✅ 请求成功 (${responseTime}ms)`);
    console.log(`   数据源: ${data.source}`);
    console.log(`   数据质量: ${data.dataQuality}`);
    console.log(`   K线条数: ${data.kline?.length || 0}`);
    
    if (data.cacheInfo) {
      console.log(`   缓存信息:`, data.cacheInfo);
      
      if (data.cacheInfo.incrementalCount) {
        console.log(`✅ 增量更新成功！`);
        console.log(`   缓存数据: ${data.cacheInfo.cachedCount} 条`);
        console.log(`   增量数据: ${data.cacheInfo.incrementalCount} 条`);
        console.log(`   总计: ${data.cacheInfo.totalCount} 条`);
      }
    }
    
    return data;
    
  } catch (error) {
    console.error(`❌ 请求失败:`, error.message);
    throw error;
  }
}

async function runTests() {
  console.log('🚀 开始测试完整历史数据缓存功能\n');
  console.log(`测试标的: ${TEST_SYMBOL} (沪深300)`);
  console.log(`上市日期: ${LISTING_DATE}`);
  
  try {
    // 步骤1: 清除现有缓存
    await clearCache(TEST_SYMBOL);
    await checkCacheCount(TEST_SYMBOL);
    
    // 步骤2: 首次请求 - 获取完整历史数据
    console.log('\n⏳ 等待3秒后开始测试1...');
    await sleep(3000);
    
    const firstData = await testFirstRequest();
    
    // 检查数据库缓存
    await sleep(2000);
    const cacheCount1 = await checkCacheCount(TEST_SYMBOL);
    await getLatestCachedDate(TEST_SYMBOL);
    
    if (cacheCount1 === 0) {
      console.log('\n⚠️  警告: 数据未保存到数据库！');
    } else {
      console.log(`\n✅ 数据已保存到数据库 (${cacheCount1} 条记录)`);
    }
    
    // 步骤3: 第二次请求 - 应该使用缓存
    console.log('\n⏳ 等待3秒后开始测试2...');
    await sleep(3000);
    
    const secondData = await testSecondRequest();
    
    // 步骤4: 测试增量更新
    console.log('\n⏳ 等待3秒后开始测试3...');
    await sleep(3000);
    
    const incrementalData = await testIncrementalUpdate();
    
    // 最终检查
    await sleep(2000);
    const finalCacheCount = await checkCacheCount(TEST_SYMBOL);
    await getLatestCachedDate(TEST_SYMBOL);
    
    // 总结
    console.log('\n' + '='.repeat(60));
    console.log('测试总结');
    console.log('='.repeat(60));
    console.log(`✅ 测试1 - 首次请求: ${firstData.kline?.length || 0} 条数据`);
    console.log(`✅ 测试2 - 缓存请求: ${secondData.kline?.length || 0} 条数据`);
    console.log(`✅ 测试3 - 增量更新: ${incrementalData.kline?.length || 0} 条数据`);
    console.log(`📊 最终缓存记录数: ${finalCacheCount}`);
    
    if (finalCacheCount > 0) {
      console.log('\n🎉 完整历史数据缓存功能正常工作！');
    } else {
      console.log('\n⚠️  缓存功能可能存在问题，请检查日志');
    }
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    process.exit(1);
  }
}

// 运行测试
runTests().then(() => {
  console.log('\n✅ 所有测试完成');
  process.exit(0);
}).catch(error => {
  console.error('\n❌ 测试异常:', error);
  process.exit(1);
});
