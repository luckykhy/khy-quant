/**
 * 测试前端API调用（最近1年数据）
 */

const axios = require('axios');

async function testFrontendAPI() {
  console.log('========================================');
  console.log('测试前端API调用（最近1年数据）');
  console.log('========================================\n');

  try {
    // 计算日期范围
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const startDate = oneYearAgo.toISOString().split('T')[0];
    const endDate = new Date().toISOString().split('T')[0];

    console.log('📋 测试参数:');
    console.log('   标的: sh000300 (沪深300)');
    console.log('   开始日期:', startDate);
    console.log('   结束日期:', endDate);
    console.log('   周期: daily');
    console.log('   预期数据量: ~250条\n');

    // 构建API URL
    const apiUrl = `http://localhost:3000/api/comprehensive-data/kline?symbol=sh000300&startDate=${startDate}&endDate=${endDate}&period=daily`;
    console.log('📡 API URL:', apiUrl);
    console.log();

    // 发送请求
    console.log('⏳ 发送请求...');
    const startTime = Date.now();
    
    const response = await axios.get(apiUrl, {
      timeout: 30000 // 30秒超时
    });
    
    const duration = Date.now() - startTime;

    // 检查响应
    if (response.data.success) {
      console.log('✅ 请求成功！');
      console.log('⏱️  响应时间:', duration, 'ms');
      console.log();
      console.log('📊 响应数据:');
      console.log('   success:', response.data.success);
      console.log('   source:', response.data.source);
      console.log('   dataQuality:', response.data.dataQuality);
      console.log('   coverage:', response.data.coverage);
      console.log('   K线条数:', response.data.kline?.length || 0);
      
      if (response.data.kline && response.data.kline.length > 0) {
        const firstKline = response.data.kline[0];
        const lastKline = response.data.kline[response.data.kline.length - 1];
        
        console.log();
        console.log('📈 数据范围:');
        console.log('   最早日期:', firstKline.time);
        console.log('   最早收盘:', firstKline.close);
        console.log('   最新日期:', lastKline.time);
        console.log('   最新收盘:', lastKline.close);
      }
      
      console.log();
      console.log('========================================');
      console.log('✅ 测试通过！前端应该能正常加载数据');
      console.log('========================================');
      console.log();
      console.log('📋 下一步操作:');
      console.log('   1. 清除浏览器缓存 (Ctrl+Shift+Delete)');
      console.log('   2. 刷新交易页面 (Ctrl+F5)');
      console.log('   3. 打开开发者工具 (F12) 查看控制台');
      console.log();
      console.log('🔍 预期前端日志:');
      console.log('   ✓ "📅 真实数据，使用最近1年: [日期] (约250条数据)"');
      console.log('   ✓ "📡 API URL: /api/api/comprehensive-data/kline?..."');
      console.log('   ✓ "✅ 后端API响应: AKShare 数据条数: 250+"');
      console.log('   ✓ "✅ 数据源状态已更新为: AKShare"');
      
    } else {
      console.log('❌ 请求失败:', response.data.message || '未知错误');
      process.exit(1);
    }
    
  } catch (error) {
    console.log('❌ 请求失败!');
    console.log();
    
    if (error.response) {
      console.log('📥 服务器响应:');
      console.log('   状态码:', error.response.status);
      console.log('   状态文本:', error.response.statusText);
      console.log('   错误信息:', error.response.data);
    } else if (error.request) {
      console.log('📡 网络错误:');
      console.log('   无法连接到后端服务');
      console.log('   请确保后端服务正在运行 (npm start)');
    } else {
      console.log('❌ 错误:', error.message);
    }
    
    console.log();
    console.log('💡 故障排查:');
    console.log('   1. 检查后端服务是否运行: curl http://localhost:3000/api/health');
    console.log('   2. 检查端口是否被占用: netstat -ano | findstr :3000');
    console.log('   3. 查看后端日志是否有错误');
    
    process.exit(1);
  }
}

// 运行测试
testFrontendAPI();
