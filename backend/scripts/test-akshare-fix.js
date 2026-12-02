/**
 * 测试AKShare修复 - 验证前端测试接口是否返回真实数据
 */
const axios = require('axios');

async function testAKShareFix() {
  console.log('🧪 开始测试AKShare修复...\n');
  
  try {
    const baseURL = 'http://localhost:3000';
    
    // 测试AKShare数据源
    console.log('📊 测试 AKShare 数据源...');
    const response = await axios.get(`${baseURL}/api/comprehensive-data/test-source/akshare`, {
      timeout: 60000
    });
    
    console.log('\n✅ 响应成功!');
    console.log('响应时间:', response.data.responseTime, 'ms');
    console.log('数据条数:', response.data.dataCount);
    console.log('是否预定义:', response.data.isPredefined);
    console.log('\n样本数据:');
    
    response.data.samples.forEach((sample, index) => {
      console.log(`\n${index + 1}. ${sample.name} (${sample.symbol})`);
      console.log(`   价格: ¥${sample.price}`);
      console.log(`   涨跌: ${sample.change}%`);
      console.log(`   数据源: ${sample.dataSource}`);
      console.log(`   是否预定义: ${sample.isPredefined ? '是' : '否'}`);
    });
    
    // 验证结果
    console.log('\n\n🔍 验证结果:');
    const allRealData = response.data.samples.every(s => !s.isPredefined);
    const allFromAKShare = response.data.samples.every(s => 
      s.dataSource && s.dataSource.includes('AKShare')
    );
    
    if (allRealData && allFromAKShare) {
      console.log('✅ 修复成功! 所有数据都来自AKShare真实数据源');
      console.log('✅ isPredefined = false (真实数据)');
      console.log('✅ dataSource 包含 "AKShare"');
    } else {
      console.log('❌ 修复失败! 仍在使用预定义数据');
      console.log('   allRealData:', allRealData);
      console.log('   allFromAKShare:', allFromAKShare);
    }
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

// 运行测试
testAKShareFix();
