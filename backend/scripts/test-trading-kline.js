/**
 * 测试交易页面的K线数据请求
 * 模拟前端实际的请求方式
 */
const axios = require('axios');

const baseURL = 'http://localhost:3000';

async function testTradingKline() {
  console.log('='.repeat(60));
  console.log('测试交易页面 K线数据请求');
  console.log('='.repeat(60));
  console.log();

  try {
    // 模拟前端的请求参数
    const symbol = 'sh000300';  // 沪深300
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 6); // 6个月前
    
    const params = {
      symbol: symbol,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      period: 'daily'
    };
    
    console.log(`📊 请求参数:`);
    console.log(`   标的: ${params.symbol}`);
    console.log(`   开始日期: ${params.startDate}`);
    console.log(`   结束日期: ${params.endDate}`);
    console.log(`   周期: ${params.period}`);
    console.log();

    const url = `${baseURL}/api/comprehensive-data/kline`;
    console.log(`请求: GET ${url}`);
    console.log();

    const startTime = Date.now();
    const response = await axios.get(url, {
      params: params,
      timeout: 120000
    });

    const elapsed = Date.now() - startTime;
    const data = response.data;

    console.log('✅ 响应成功');
    console.log(`⏱️  响应时间: ${elapsed}ms`);
    console.log();

    console.log('📊 关键字段:');
    console.log(`   success: ${data.success}`);
    console.log(`   source: "${data.source}"`);
    console.log(`   dataQuality: "${data.dataQuality}"`);
    console.log(`   coverage: "${data.coverage}"`);
    console.log(`   isPredefined: ${data.isPredefined}`);
    console.log(`   isMockData: ${data.isMockData}`);
    console.log(`   isHistorical: ${data.isHistorical}`);
    console.log(`   K线数量: ${data.kline?.length || 0}`);
    console.log();

    if (data.sourceInfo) {
      console.log('📡 数据源信息:');
      console.log(`   名称: ${data.sourceInfo.name}`);
      console.log(`   优先级: ${data.sourceInfo.priority}`);
      console.log();
    }

    if (data.dataComposition) {
      console.log('📈 数据组成:');
      console.log(`   ${JSON.stringify(data.dataComposition, null, 2)}`);
      console.log();
    }

    // 前端判断逻辑
    console.log('='.repeat(60));
    console.log('前端判断逻辑测试:');
    console.log('='.repeat(60));
    
    const isRealData = data.source !== '增强模拟数据' && 
                       data.source !== '模拟数据' && 
                       !data.isMockData;
    
    console.log(`source !== '增强模拟数据': ${data.source !== '增强模拟数据'}`);
    console.log(`source !== '模拟数据': ${data.source !== '模拟数据'}`);
    console.log(`!isMockData: ${!data.isMockData}`);
    console.log();
    console.log(`👉 isRealData = ${isRealData}`);
    console.log();

    if (isRealData) {
      console.log('✅ 前端应该显示: 真实数据');
    } else {
      console.log('❌ 前端会显示: 增强模拟数据');
      console.log();
      console.log('⚠️  问题分析:');
      if (data.source === '增强模拟数据' || data.source === '模拟数据') {
        console.log(`   - source 字段是 "${data.source}"`);
        console.log('   - 后端返回了模拟数据标识');
      }
      if (data.isMockData) {
        console.log('   - isMockData 为 true');
        console.log('   - 后端标记为模拟数据');
      }
    }
    console.log('='.repeat(60));

    // 显示最新价格
    if (data.kline && data.kline.length > 0) {
      const latest = data.kline[data.kline.length - 1];
      console.log();
      console.log('📌 最新K线:');
      console.log(`   日期: ${latest.time}`);
      console.log(`   收盘: ${latest.close}`);
    }

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', JSON.stringify(error.response.data, null, 2));
      console.error('响应头:', JSON.stringify(error.response.headers, null, 2));
    } else if (error.code === 'ECONNREFUSED') {
      console.error('⚠️  无法连接到后端服务');
    }
    console.error('完整错误:', error);
  }
}

testTradingKline().then(() => {
  console.log();
  console.log('测试完成');
  process.exit(0);
}).catch(error => {
  console.error('测试异常:', error);
  process.exit(1);
});
