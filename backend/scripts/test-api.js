/**
 * 测试API返回的标的数量
 */
const axios = require('axios');

async function testAPI() {
  try {
    console.log('🧪 测试 /api/market/symbols 端点...\n');
    
    // 测试1: 不带参数（默认limit=0，不限制）
    console.log('测试1: 不带参数');
    const response1 = await axios.get('http://localhost:3000/api/market/symbols');
    const data1 = response1.data;
    console.log(`  - 返回标的数量: ${data1.data.instruments.length}`);
    console.log(`  - 统计信息:`, data1.data.stats);
    console.log(`  - 来自缓存: ${data1.fromCache}`);
    
    // 检查名称缺失
    const withoutName1 = data1.data.instruments.filter(i => !i.name || i.name.trim() === '');
    console.log(`  - 名称缺失数量: ${withoutName1.length}\n`);
    
    // 测试2: limit=100
    console.log('测试2: limit=100');
    const response2 = await axios.get('http://localhost:3000/api/market/symbols?limit=100');
    const data2 = response2.data;
    console.log(`  - 返回标的数量: ${data2.data.instruments.length}`);
    const withoutName2 = data2.data.instruments.filter(i => !i.name || i.name.trim() === '');
    console.log(`  - 名称缺失数量: ${withoutName2.length}\n`);
    
    // 测试3: type=stock
    console.log('测试3: type=stock');
    const response3 = await axios.get('http://localhost:3000/api/market/symbols?type=stock');
    const data3 = response3.data;
    console.log(`  - 返回标的数量: ${data3.data.instruments.length}`);
    const withoutName3 = data3.data.instruments.filter(i => !i.name || i.name.trim() === '');
    console.log(`  - 名称缺失数量: ${withoutName3.length}\n`);
    
    // 显示前10个标的样本
    console.log('📋 前10个标的样本:');
    data1.data.instruments.slice(0, 10).forEach((item, index) => {
      console.log(`  ${index + 1}. ${item.symbol} - ${item.name} (${item.type})`);
    });
    
    console.log('\n✅ 测试完成');
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

testAPI();
