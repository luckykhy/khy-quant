/**
 * 测试K线数据API
 */
const axios = require('axios');

const baseURL = 'http://localhost:3000';

async function testKlineAPI() {
  console.log('='.repeat(60));
  console.log('测试 K线数据 API');
  console.log('='.repeat(60));
  console.log();

  try {
    // 测试沪深300K线
    const symbol = 'sh000300';
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    console.log(`📊 测试标的: ${symbol}`);
    console.log(`   日期范围: ${startDate} 到 ${endDate}`);
    console.log();

    const url = `${baseURL}/api/comprehensive-data/kline`;
    console.log(`请求: GET ${url}`);
    console.log(`参数:`, { symbol, startDate, endDate, period: 'daily' });
    console.log();

    const startTime = Date.now();
    const response = await axios.get(url, {
      params: {
        symbol,
        startDate,
        endDate,
        period: 'daily'
      },
      timeout: 120000 // 2分钟超时
    });

    const elapsed = Date.now() - startTime;

    console.log('✅ 响应成功');
    console.log(`⏱️  响应时间: ${elapsed}ms (${(elapsed/1000).toFixed(2)}秒)`);
    console.log();

    const data = response.data;

    console.log('📊 响应数据:');
    console.log(`   成功: ${data.success}`);
    console.log(`   数据源: ${data.source}`);
    console.log(`   数据质量: ${data.dataQuality}`);
    console.log(`   覆盖范围: ${data.coverage}`);
    console.log(`   是否混合: ${data.isHybrid}`);
    console.log(`   是否预定义: ${data.isPredefined}`);
    console.log(`   K线数量: ${data.kline?.length || 0}`);
    console.log();

    if (data.dataComposition) {
      console.log('📈 数据组成:');
      console.log(`   ${JSON.stringify(data.dataComposition, null, 2)}`);
      console.log();
    }

    if (data.kline && data.kline.length > 0) {
      console.log('📊 K线数据样本:');
      console.log('   最早3条:');
      data.kline.slice(0, 3).forEach((k, i) => {
        console.log(`     ${i+1}. ${k.time}: 开=${k.open}, 高=${k.high}, 低=${k.low}, 收=${k.close}`);
      });
      console.log('   最新3条:');
      data.kline.slice(-3).forEach((k, i) => {
        const idx = data.kline.length - 3 + i + 1;
        console.log(`     ${idx}. ${k.time}: 开=${k.open}, 高=${k.high}, 低=${k.low}, 收=${k.close}`);
      });
      console.log();

      const latest = data.kline[data.kline.length - 1];
      console.log('📌 最新价格:');
      console.log(`   日期: ${latest.time}`);
      console.log(`   收盘: ${latest.close}`);
      console.log();
    }

    // 判断数据类型
    console.log('='.repeat(60));
    if (data.source && data.source.includes('AKShare')) {
      console.log('✅ 使用 AKShare 真实数据');
    } else if (data.source && data.source.includes('模拟')) {
      console.log('⚠️  使用模拟数据');
      console.log('   原因: 可能是数据源未正确配置或获取失败');
    } else {
      console.log(`ℹ️  数据源: ${data.source}`);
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
testKlineAPI().then(() => {
  console.log();
  console.log('测试完成');
  process.exit(0);
}).catch(error => {
  console.error('测试异常:', error);
  process.exit(1);
});
