/**
 * 测试路由是否正确注册
 */
const axios = require('axios');

async function testRoute() {
  console.log('🧪 测试路由注册...\n');
  
  const baseURL = 'http://localhost:3000';
  
  try {
    // 测试1: 健康检查
    console.log('1️⃣ 测试健康检查...');
    const healthResponse = await axios.get(`${baseURL}/api/health`);
    console.log('✅ 健康检查成功:', healthResponse.data);
    
    // 测试2: 数据源状态
    console.log('\n2️⃣ 测试数据源状态...');
    const statusResponse = await axios.get(`${baseURL}/api/comprehensive-data/sources/status`);
    console.log('✅ 数据源状态成功');
    console.log('   启用的数据源:', Object.keys(statusResponse.data.sources || {}).filter(k => statusResponse.data.sources[k].enabled));
    
    // 测试3: AKShare测试路由
    console.log('\n3️⃣ 测试 AKShare 路由...');
    const akshareResponse = await axios.get(`${baseURL}/api/comprehensive-data/test-source/akshare`, {
      timeout: 60000
    });
    console.log('✅ AKShare测试路由成功');
    console.log('   数据条数:', akshareResponse.data.dataCount);
    console.log('   是否预定义:', akshareResponse.data.isPredefined);
    
    if (akshareResponse.data.samples && akshareResponse.data.samples.length > 0) {
      console.log('\n   样本数据:');
      akshareResponse.data.samples.forEach((sample, index) => {
        console.log(`   ${index + 1}. ${sample.name} (${sample.symbol})`);
        console.log(`      价格: ¥${sample.price}, 涨跌: ${sample.change}%`);
        console.log(`      数据源: ${sample.dataSource}, 预定义: ${sample.isPredefined}`);
      });
    }
    
    console.log('\n✅ 所有测试通过!');
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    if (error.response) {
      console.error('   状态码:', error.response.status);
      console.error('   响应:', error.response.data);
    } else if (error.code === 'ECONNREFUSED') {
      console.error('   ⚠️  无法连接到后端服务,请确保后端已启动');
    }
  }
}

testRoute();
