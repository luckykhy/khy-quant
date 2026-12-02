/**
 * 测试500错误 - 直接调用API
 */
const axios = require('axios');

console.log('═'.repeat(60));
console.log('测试500错误');
console.log('═'.repeat(60));

async function test() {
  try {
    const url = 'http://localhost:3000/api/comprehensive-data/kline?symbol=sh000300&startDate=2005-04-08&endDate=2026-03-02&period=daily';
    
    console.log('\n[请求]');
    console.log('URL:', url);
    console.log('\n发送请求...\n');
    
    const response = await axios.get(url, {
      timeout: 120000,
      validateStatus: () => true // 接受所有状态码
    });
    
    console.log('[响应]');
    console.log('状态码:', response.status);
    console.log('状态文本:', response.statusText);
    
    if (response.status === 500) {
      console.log('\n❌ 500错误详情:');
      console.log(JSON.stringify(response.data, null, 2));
    } else {
      console.log('\n✅ 成功');
      console.log('数据源:', response.data.source);
      console.log('K线条数:', response.data.kline?.length || 0);
    }
    
  } catch (error) {
    console.error('\n❌ 请求失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

test().then(() => {
  console.log('\n' + '═'.repeat(60));
  console.log('测试完成');
  console.log('═'.repeat(60));
});
