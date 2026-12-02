/**
 * 调试完整请求流程
 * 查看每一步的参数传递
 */

const axios = require('axios');

async function debugRequest() {
  console.log('🔍 调试完整请求流程\n');
  console.log('='.repeat(60));
  
  try {
    const url = 'http://localhost:3000/api/comprehensive-data/kline?symbol=sh000300&startDate=2005-04-08&period=daily';
    console.log(`请求URL: ${url}\n`);
    console.log('⏳ 请求中...\n');
    
    const response = await axios.get(url, { timeout: 60000 });
    const data = response.data;
    
    console.log('='.repeat(60));
    console.log('响应数据');
    console.log('='.repeat(60));
    console.log(`数据源: ${data.source}`);
    console.log(`数据质量: ${data.dataQuality}`);
    console.log(`K线条数: ${data.kline?.length || 0}`);
    
    if (data.kline && data.kline.length > 0) {
      console.log(`最早日期: ${data.kline[0].time}`);
      console.log(`最新日期: ${data.kline[data.kline.length - 1].time}`);
    }
    
    if (data.cacheInfo) {
      console.log(`\n缓存信息:`);
      console.log(JSON.stringify(data.cacheInfo, null, 2));
    }
    
    console.log('\n请查看后端控制台日志，看看：');
    console.log('1. convertToAKShareFormat 的输出');
    console.log('2. Python脚本接收到的参数');
    console.log('3. Python脚本返回的数据量');
    
  } catch (error) {
    console.error('\n❌ 请求失败:', error.message);
  }
}

debugRequest().then(() => {
  console.log('\n✅ 调试完成');
  console.log('\n💡 提示: 请同时查看后端控制台的输出');
  process.exit(0);
});
