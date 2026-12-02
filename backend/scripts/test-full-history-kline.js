/**
 * 测试完整历史K线数据获取
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3000';

async function testKlineHistory(symbol, expectedStartDate) {
  console.log(`\n========================================`);
  console.log(`测试: ${symbol}`);
  console.log(`========================================`);
  
  try {
    // 计算startDate（从上市日期或1990年开始）
    const startDate = expectedStartDate || '1990-01-01';
    const endDate = new Date().toISOString().split('T')[0];
    
    const url = `${API_BASE}/comprehensive-data/kline?symbol=${symbol}&startDate=${startDate}&endDate=${endDate}&period=daily`;
    
    console.log(`📡 请求URL: ${url}`);
    console.log(`📅 日期范围: ${startDate} 到 ${endDate}`);
    
    const response = await axios.get(url, {
      timeout: 120000 // 120秒超时
    });
    
    const data = response.data;
    
    console.log(`\n✅ 请求成功`);
    console.log(`   数据源: ${data.source}`);
    console.log(`   K线条数: ${data.kline?.length || 0}`);
    
    if (data.kline && data.kline.length > 0) {
      const firstCandle = data.kline[0];
      const lastCandle = data.kline[data.kline.length - 1];
      
      console.log(`   最早日期: ${firstCandle.time}`);
      console.log(`   最新日期: ${lastCandle.time}`);
      console.log(`   最新价格: ${lastCandle.close}`);
      
      // 计算数据覆盖的年数
      const firstDate = new Date(firstCandle.time);
      const lastDate = new Date(lastCandle.time);
      const years = (lastDate - firstDate) / (1000 * 60 * 60 * 24 * 365);
      
      console.log(`   数据跨度: ${years.toFixed(1)} 年`);
      
      // 验证是否从预期日期开始
      const expectedDate = new Date(startDate);
      const actualDate = new Date(firstCandle.time);
      const daysDiff = Math.abs((actualDate - expectedDate) / (1000 * 60 * 60 * 24));
      
      if (daysDiff <= 30) {
        console.log(`   ✅ 数据起始日期正确（误差${Math.floor(daysDiff)}天）`);
      } else {
        console.log(`   ⚠️ 数据起始日期不符（误差${Math.floor(daysDiff)}天）`);
        console.log(`      预期: ${startDate}`);
        console.log(`      实际: ${firstCandle.time}`);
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

async function runTests() {
  console.log('========================================');
  console.log('测试完整历史K线数据获取');
  console.log('========================================');
  console.log('');
  console.log('测试目标：验证前端传递startDate参数后，后端返回完整历史数据');
  console.log('');
  
  // 等待服务启动
  console.log('⏳ 等待后端服务启动...');
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // 测试不同的标的
  await testKlineHistory('sh000300', '2005-04-08'); // 沪深300
  await testKlineHistory('000001', '1991-04-03');   // 平安银行
  await testKlineHistory('600519', '2001-08-27');   // 贵州茅台
  await testKlineHistory('600000', '1990-01-01');   // 浦发银行（使用默认日期）
  
  console.log(`\n========================================`);
  console.log(`测试完成`);
  console.log(`========================================`);
  console.log('');
  console.log('预期结果：');
  console.log('  - 所有标的都应该返回从上市日期（或1990年）开始的完整历史数据');
  console.log('  - K线条数应该在几百到几千条之间（取决于上市时间）');
  console.log('  - 数据跨度应该在10-30年之间');
  console.log('');
}

// 运行测试
runTests().catch(console.error);
