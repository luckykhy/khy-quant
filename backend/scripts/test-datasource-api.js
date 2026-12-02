// 测试数据源API
const axios = require('axios');

const API_BASE = 'http://localhost:3000/api';

async function testDataSource() {
  try {
    console.log('测试数据源API...\n');
    
    // 测试AKShare数据源
    console.log('1. 测试AKShare数据源');
    console.log('='.repeat(60));
    
    const response = await axios.get(`${API_BASE}/comprehensive/test-source/akshare`, {
      params: { limit: 3 }
    });
    
    console.log('响应状态:', response.status);
    console.log('响应数据:', JSON.stringify(response.data, null, 2));
    
    console.log('\n详细分析:');
    console.log('-'.repeat(60));
    console.log('成功:', response.data.success);
    console.log('数据数量:', response.data.dataCount);
    console.log('响应时间:', response.data.responseTime, 'ms');
    console.log('是否预定义:', response.data.isPredefined);
    console.log('消息:', response.data.message);
    
    if (response.data.samples && response.data.samples.length > 0) {
      console.log('\n样本数据:');
      response.data.samples.forEach((sample, index) => {
        console.log(`\n  [${index + 1}] ${sample.name} (${sample.symbol})`);
        console.log(`      类型: ${sample.type}`);
        console.log(`      价格: ¥${sample.price}`);
        console.log(`      涨跌: ${sample.change}%`);
        console.log(`      数据源: ${sample.dataSource}`);
        console.log(`      预定义: ${sample.isPredefined ? '是' : '否'}`);
      });
    }
    
    console.log('\n' + '='.repeat(60));
    
    if (response.data.isPredefined) {
      console.log('❌ 测试失败: 仍然返回预定义数据');
      console.log('\n可能的原因:');
      console.log('  1. 后端服务未重启，仍在使用旧代码');
      console.log('  2. Python脚本路径配置错误');
      console.log('  3. 数据来自数据库缓存，而不是Python脚本');
      console.log('  4. 判断逻辑有误');
    } else {
      console.log('✅ 测试成功: 返回真实数据');
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

testDataSource();
