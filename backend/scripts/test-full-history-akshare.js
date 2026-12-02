/**
 * 测试AKShare获取完整历史数据
 * 验证从2005年开始获取沪深300的完整历史数据
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const TEST_SYMBOL = 'sh000300';
const LISTING_DATE = '2005-04-08';

async function testFullHistory() {
  console.log('🚀 测试AKShare获取完整历史数据\n');
  console.log(`标的: ${TEST_SYMBOL} (沪深300)`);
  console.log(`上市日期: ${LISTING_DATE}`);
  console.log(`预期数据量: 约5000条（从2005年至今）\n`);
  console.log('='.repeat(60));
  
  try {
    const url = `${BASE_URL}/api/comprehensive-data/kline?symbol=${TEST_SYMBOL}&startDate=${LISTING_DATE}&period=daily`;
    console.log(`\n📡 请求URL: ${url}`);
    console.log(`⏳ 请求中... (预计需要10-30秒)\n`);
    
    const startTime = Date.now();
    const response = await axios.get(url, { timeout: 120000 }); // 120秒超时
    const data = response.data;
    const responseTime = Date.now() - startTime;
    
    console.log('='.repeat(60));
    console.log('响应结果');
    console.log('='.repeat(60));
    console.log(`✅ 请求成功 (${responseTime}ms = ${(responseTime/1000).toFixed(1)}秒)`);
    console.log(`\n数据源: ${data.source}`);
    console.log(`数据质量: ${data.dataQuality}`);
    console.log(`K线条数: ${data.kline?.length || 0}`);
    
    if (data.kline && data.kline.length > 0) {
      const firstDate = data.kline[0].time;
      const lastDate = data.kline[data.kline.length - 1].time;
      
      console.log(`\n时间范围:`);
      console.log(`  最早日期: ${firstDate}`);
      console.log(`  最新日期: ${lastDate}`);
      
      // 计算时间跨度
      const startDate = new Date(firstDate);
      const endDate = new Date(lastDate);
      const daysDiff = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24));
      const yearsDiff = (daysDiff / 365).toFixed(1);
      
      console.log(`  时间跨度: ${daysDiff} 天 (约 ${yearsDiff} 年)`);
      
      // 显示前5条数据
      console.log(`\n前5条数据:`);
      for (let i = 0; i < Math.min(5, data.kline.length); i++) {
        const k = data.kline[i];
        console.log(`  ${i+1}. ${k.time}: 开=${k.open}, 高=${k.high}, 低=${k.low}, 收=${k.close}`);
      }
      
      // 显示最后5条数据
      console.log(`\n最后5条数据:`);
      const start = Math.max(0, data.kline.length - 5);
      for (let i = start; i < data.kline.length; i++) {
        const k = data.kline[i];
        console.log(`  ${i-start+1}. ${k.time}: 开=${k.open}, 高=${k.high}, 低=${k.low}, 收=${k.close}`);
      }
      
      // 验证结果
      console.log('\n' + '='.repeat(60));
      console.log('验证结果');
      console.log('='.repeat(60));
      
      const firstYear = new Date(firstDate).getFullYear();
      const expectedFirstYear = 2005;
      
      if (data.kline.length >= 4000) {
        console.log(`✅ 数据量充足: ${data.kline.length} 条 (>= 4000条)`);
      } else {
        console.log(`⚠️  数据量不足: ${data.kline.length} 条 (< 4000条)`);
      }
      
      if (firstYear === expectedFirstYear) {
        console.log(`✅ 起始年份正确: ${firstYear} (预期 ${expectedFirstYear})`);
      } else {
        console.log(`⚠️  起始年份不正确: ${firstYear} (预期 ${expectedFirstYear})`);
      }
      
      if (yearsDiff >= 18) {
        console.log(`✅ 时间跨度充足: ${yearsDiff} 年 (>= 18年)`);
      } else {
        console.log(`⚠️  时间跨度不足: ${yearsDiff} 年 (< 18年)`);
      }
      
      // 总结
      if (data.kline.length >= 4000 && firstYear === expectedFirstYear && yearsDiff >= 18) {
        console.log(`\n🎉 完整历史数据获取成功！`);
        console.log(`   - 数据量: ${data.kline.length} 条`);
        console.log(`   - 时间跨度: ${yearsDiff} 年`);
        console.log(`   - 数据源: ${data.source}`);
      } else {
        console.log(`\n⚠️  数据可能不完整，请检查上面的验证结果`);
      }
      
    } else {
      console.log('\n❌ 没有返回K线数据');
    }
    
    if (data.cacheInfo) {
      console.log(`\n缓存信息:`);
      console.log(`  ${JSON.stringify(data.cacheInfo, null, 2)}`);
    }
    
  } catch (error) {
    console.error('\n❌ 请求失败:', error.message);
    if (error.response) {
      console.error(`状态码: ${error.response.status}`);
      console.error(`错误: ${error.response.data?.message || error.response.statusText}`);
    }
    if (error.code === 'ECONNABORTED') {
      console.error('\n提示: 请求超时，可能是因为数据量太大。请确保后端服务正常运行。');
    }
  }
}

testFullHistory().then(() => {
  console.log('\n✅ 测试完成');
  process.exit(0);
}).catch(error => {
  console.error('\n❌ 异常:', error);
  process.exit(1);
});
