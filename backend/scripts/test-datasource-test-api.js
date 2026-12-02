/**
 * 测试数据源测试API
 */
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testDataSourceAPI() {
  console.log('════════════════════════════════════════════════════════════');
  console.log('测试数据源测试API');
  console.log('════════════════════════════════════════════════════════════\n');

  const dataSources = [
    { key: 'akshare', name: 'AKShare' },
    { key: 'adata', name: 'AData' },
    { key: 'efinance', name: 'EFinance' },
    { key: 'khyshare', name: 'KHYShare增强模拟数据' },
    { key: 'mock', name: '增强模拟数据' }
  ];

  for (const source of dataSources) {
    console.log(`\n[测试] ${source.name} (${source.key})`);
    console.log('─'.repeat(60));
    
    try {
      const url = `${BASE_URL}/api/comprehensive-data/test-source/${source.key}`;
      console.log(`请求URL: ${url}`);
      
      const startTime = Date.now();
      const response = await axios.get(url, {
        params: { limit: 2 },
        timeout: 30000
      });
      const responseTime = Date.now() - startTime;
      
      console.log(`✅ 响应成功 (${responseTime}ms)`);
      console.log(`状态码: ${response.status}`);
      console.log(`响应数据:`, JSON.stringify(response.data, null, 2));
      
      if (response.data.success) {
        console.log(`\n✅ ${source.name} 测试成功`);
        console.log(`  - 数据条数: ${response.data.dataCount}`);
        console.log(`  - 响应时间: ${response.data.responseTime}ms`);
        console.log(`  - 是否预定义: ${response.data.isPredefined}`);
        
        if (response.data.samples && response.data.samples.length > 0) {
          console.log(`  - 样本数据:`);
          response.data.samples.forEach(s => {
            console.log(`    * ${s.symbol} ${s.name}: ¥${s.price} (${s.change}%)`);
            console.log(`      数据源: ${s.dataSource}, 预定义: ${s.isPredefined}`);
          });
        }
      } else {
        console.log(`\n❌ ${source.name} 测试失败`);
        console.log(`  错误信息: ${response.data.message}`);
      }
      
    } catch (error) {
      console.log(`\n❌ ${source.name} 请求失败`);
      
      if (error.response) {
        console.log(`  状态码: ${error.response.status}`);
        console.log(`  错误信息: ${JSON.stringify(error.response.data, null, 2)}`);
      } else if (error.request) {
        console.log(`  无响应 - 后端可能未启动`);
        console.log(`  错误: ${error.message}`);
      } else {
        console.log(`  错误: ${error.message}`);
      }
    }
  }
  
  console.log('\n════════════════════════════════════════════════════════════');
  console.log('测试完成');
  console.log('════════════════════════════════════════════════════════════');
}

// 运行测试
testDataSourceAPI().catch(error => {
  console.error('测试脚本执行失败:', error);
  process.exit(1);
});
