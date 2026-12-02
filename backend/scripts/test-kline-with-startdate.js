/**
 * 测试K线API是否正确处理startDate参数
 * 用法: node test-kline-with-startdate.js [symbol]
 * 示例: node test-kline-with-startdate.js 399001
 */

const axios = require('axios');

async function testKlineAPI(symbol = null) {
  console.log('========================================');
  console.log('测试K线API - startDate参数');
  console.log('========================================\n');
  
  let tests;
  
  if (symbol) {
    // 如果提供了symbol参数，只测试该symbol
    tests = [
      {
        name: `${symbol} - 带startDate`,
        url: `http://localhost:3000/api/comprehensive-data/kline?symbol=${symbol}&startDate=1991-04-03&endDate=2026-03-02&period=daily`
      }
    ];
  } else {
    // 默认测试
    tests = [
      {
        name: '深证成指 - 带startDate',
        url: 'http://localhost:3000/api/comprehensive-data/kline?symbol=399001&startDate=1991-04-03&endDate=2026-03-02&period=daily'
      },
      {
        name: '深证成指 - 不带startDate',
        url: 'http://localhost:3000/api/comprehensive-data/kline?symbol=399001&endDate=2026-03-02&period=daily'
      },
      {
        name: '平安银行 - 带startDate',
        url: 'http://localhost:3000/api/comprehensive-data/kline?symbol=000001&startDate=1991-04-03&endDate=2026-03-02&period=daily'
      }
    ];
  }
  
  for (const test of tests) {
    console.log(`\n测试: ${test.name}`);
    console.log(`URL: ${test.url}`);
    console.log('-'.repeat(80));
    
    try {
      const response = await axios.get(test.url, {
        timeout: 30000
      });
      
      const data = response.data;
      
      console.log(`✅ 请求成功`);
      console.log(`   数据源: ${data.source}`);
      console.log(`   数据质量: ${data.dataQuality || 'N/A'}`);
      console.log(`   K线条数: ${data.kline?.length || 0}`);
      
      if (data.kline && data.kline.length > 0) {
        const firstCandle = data.kline[0];
        const lastCandle = data.kline[data.kline.length - 1];
        
        console.log(`   最早日期: ${firstCandle.time}`);
        console.log(`   最新日期: ${lastCandle.time}`);
        console.log(`   最新价格: ${lastCandle.close}`);
        
        // 计算数据跨度
        const firstDate = new Date(firstCandle.time);
        const lastDate = new Date(lastCandle.time);
        const days = Math.floor((lastDate - firstDate) / (1000 * 60 * 60 * 24));
        const years = (days / 365).toFixed(1);
        
        console.log(`   数据跨度: ${days}天 (${years}年)`);
        
        // 判断是否为完整历史数据
        if (days > 3650) { // 超过10年
          console.log(`   ✅ 完整历史数据`);
        } else if (days > 365) {
          console.log(`   ⚠️ 部分历史数据`);
        } else {
          console.log(`   ❌ 只有最近数据`);
        }
        
        // 检查数据源
        if (data.source === 'AKShare') {
          console.log(`   ✅ 数据源正确：AKShare`);
        } else if (data.source === '增强模拟数据' || data.source.includes('模拟')) {
          console.log(`   ❌ 数据源错误：${data.source}（应该是AKShare）`);
        } else {
          console.log(`   ⚠️ 数据源：${data.source}`);
        }
      } else {
        console.log(`   ❌ 没有K线数据`);
      }
      
    } catch (error) {
      console.error(`❌ 请求失败:`, error.message);
      if (error.response) {
        console.error(`   状态码: ${error.response.status}`);
        console.error(`   错误信息: ${error.response.data?.message || error.response.data}`);
      }
    }
  }
  
  console.log('\n========================================');
  console.log('测试完成');
  console.log('========================================');
}

// 从命令行参数获取symbol
const symbol = process.argv[2];

// 运行测试
testKlineAPI(symbol).catch(console.error);
