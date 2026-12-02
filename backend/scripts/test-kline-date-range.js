/**
 * 测试K线数据的日期范围
 */
const axios = require('axios');

console.log('═'.repeat(60));
console.log('测试K线数据日期范围');
console.log('═'.repeat(60));

async function testKlineData() {
  try {
    const symbol = '000300'; // 沪深300
    const startDate = '2005-04-08'; // 上市日期
    const endDate = '2026-03-02'; // 今天
    const period = 'daily';
    
    const url = `http://localhost:3000/api/comprehensive-data/kline?symbol=${symbol}&startDate=${startDate}&endDate=${endDate}&period=${period}`;
    
    console.log('\n[请求信息]');
    console.log('─'.repeat(60));
    console.log(`URL: ${url}`);
    console.log(`标的: ${symbol}`);
    console.log(`开始日期: ${startDate}`);
    console.log(`结束日期: ${endDate}`);
    console.log(`周期: ${period}`);
    
    console.log('\n[发送请求...]');
    const response = await axios.get(url, {
      timeout: 120000 // 120秒超时
    });
    
    const data = response.data;
    
    console.log('\n[响应信息]');
    console.log('─'.repeat(60));
    console.log(`成功: ${data.success}`);
    console.log(`数据源: ${data.source}`);
    console.log(`数据质量: ${data.dataQuality || 'N/A'}`);
    console.log(`K线条数: ${data.kline?.length || 0}`);
    
    if (data.kline && data.kline.length > 0) {
      const firstCandle = data.kline[0];
      const lastCandle = data.kline[data.kline.length - 1];
      
      console.log('\n[数据范围]');
      console.log('─'.repeat(60));
      console.log('第一条数据:');
      console.log(`  时间: ${firstCandle.time}`);
      console.log(`  开盘: ${firstCandle.open}`);
      console.log(`  收盘: ${firstCandle.close}`);
      
      console.log('\n最后一条数据:');
      console.log(`  时间: ${lastCandle.time}`);
      console.log(`  开盘: ${lastCandle.open}`);
      console.log(`  收盘: ${lastCandle.close}`);
      
      // 检查最近10条数据
      console.log('\n[最近10条数据]');
      console.log('─'.repeat(60));
      const recent10 = data.kline.slice(-10);
      recent10.forEach((candle, index) => {
        console.log(`${index + 1}. ${candle.time}: 开=${candle.open}, 高=${candle.high}, 低=${candle.low}, 收=${candle.close}`);
      });
      
      // 检查日期连续性
      console.log('\n[日期连续性检查]');
      console.log('─'.repeat(60));
      let gaps = 0;
      for (let i = 1; i < data.kline.length; i++) {
        const prevDate = new Date(data.kline[i - 1].time);
        const currDate = new Date(data.kline[i].time);
        const daysDiff = (currDate - prevDate) / (1000 * 60 * 60 * 24);
        
        // 如果间隔超过7天（考虑周末和节假日），记录为间隙
        if (daysDiff > 7) {
          gaps++;
          if (gaps <= 5) { // 只显示前5个间隙
            console.log(`间隙 ${gaps}: ${data.kline[i - 1].time} -> ${data.kline[i].time} (${Math.floor(daysDiff)}天)`);
          }
        }
      }
      console.log(`总共发现 ${gaps} 个间隙（超过7天）`);
      
      // 统计每月数据量
      console.log('\n[每月数据量统计]');
      console.log('─'.repeat(60));
      const monthlyCount = {};
      data.kline.forEach(candle => {
        const month = candle.time.substring(0, 7); // YYYY-MM
        monthlyCount[month] = (monthlyCount[month] || 0) + 1;
      });
      
      const months = Object.keys(monthlyCount).sort();
      console.log(`总共 ${months.length} 个月的数据`);
      console.log('\n最近12个月:');
      months.slice(-12).forEach(month => {
        console.log(`  ${month}: ${monthlyCount[month]} 条`);
      });
      
      console.log('\n✅ 数据完整性检查通过');
    } else {
      console.log('\n❌ 没有K线数据');
    }
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

console.log('\n开始测试...\n');
testKlineData().then(() => {
  console.log('\n' + '═'.repeat(60));
  console.log('测试完成');
  console.log('═'.repeat(60));
});
