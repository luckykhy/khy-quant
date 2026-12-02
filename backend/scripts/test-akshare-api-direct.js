/**
 * 直接测试 AKShare API 修复
 * 不需要单独运行 Python，通过 Node.js 调用服务
 */
const axios = require('axios');

const baseURL = 'http://localhost:3000';

async function testAKShareFix() {
  console.log('='.repeat(60));
  console.log('测试 AKShare 数据获取修复');
  console.log('='.repeat(60));
  console.log();

  try {
    // 测试 AKShare 数据源
    console.log('📊 测试 AKShare 数据源...');
    console.log('请求: GET /api/comprehensive-data/test-source/akshare?limit=3');
    console.log();

    const startTime = Date.now();
    const response = await axios.get(`${baseURL}/api/comprehensive-data/test-source/akshare`, {
      params: { limit: 3 },
      timeout: 180000 // 3分钟超时
    });

    const elapsed = Date.now() - startTime;

    console.log('✅ 响应成功');
    console.log(`⏱️  响应时间: ${elapsed}ms (${(elapsed/1000).toFixed(2)}秒)`);
    console.log();

    const data = response.data;

    console.log('📊 响应数据:');
    console.log(`   成功: ${data.success}`);
    console.log(`   数据数量: ${data.dataCount}`);
    console.log(`   响应时间: ${data.responseTime}ms`);
    console.log(`   预定义数据: ${data.isPredefined}`);
    console.log(`   消息: ${data.message}`);
    console.log();

    if (data.samples && data.samples.length > 0) {
      console.log('📈 样本数据:');
      data.samples.forEach((sample, index) => {
        console.log(`   ${index + 1}. ${sample.symbol} - ${sample.name}`);
        console.log(`      类型: ${sample.type}`);
        console.log(`      价格: ${sample.price}`);
        console.log(`      涨跌: ${sample.change}%`);
        console.log(`      数据源: ${sample.dataSource}`);
        console.log(`      预定义: ${sample.isPredefined}`);
        console.log();
      });
    }

    // 判断修复是否成功
    console.log('='.repeat(60));
    if (data.success && !data.isPredefined) {
      console.log('✅ 修复成功！');
      console.log('   - 成功获取真实数据');
      console.log('   - isPredefined = false');
      console.log('   - 数据源: AKShare每日数据');
    } else if (data.success && data.isPredefined) {
      console.log('⚠️  仍在使用预定义数据');
      console.log('   - 可能是网络问题或 AKShare 接口问题');
      console.log('   - 建议检查后端日志');
    } else {
      console.log('❌ 测试失败');
      console.log('   - 请检查后端服务是否正常运行');
    }
    console.log('='.repeat(60));

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    } else if (error.code === 'ECONNREFUSED') {
      console.error('⚠️  无法连接到后端服务');
      console.error('   请确保后端服务正在运行 (http://localhost:3000)');
    }
  }
}

// 运行测试
testAKShareFix().then(() => {
  console.log();
  console.log('测试完成');
  process.exit(0);
}).catch(error => {
  console.error('测试异常:', error);
  process.exit(1);
});
