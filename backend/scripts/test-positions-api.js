/**
 * 测试持仓API
 */
const axios = require('axios');

async function testPositionsAPI() {
  try {
    console.log('🧪 测试持仓API...\n');

    // 首先登录获取token
    console.log('1. 登录获取token...');
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      username: 'admin',
      password: 'admin123'
    });

    if (!loginResponse.data.success) {
      console.error('❌ 登录失败');
      return;
    }

    const token = loginResponse.data.data.token;
    const userId = loginResponse.data.data.user.id;
    console.log(`✅ 登录成功，用户ID: ${userId}\n`);

    // 调用持仓API
    console.log('2. 获取持仓列表...');
    const positionsResponse = await axios.get('http://localhost:3000/api/trading/positions', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!positionsResponse.data.success) {
      console.error('❌ 获取持仓失败:', positionsResponse.data.message);
      return;
    }

    const positions = positionsResponse.data.data;
    const meta = positionsResponse.data.meta;

    console.log(`✅ 获取持仓成功\n`);
    console.log(`📊 统计信息:`);
    console.log(`  - 演示持仓: ${meta.demoCount}个`);
    console.log(`  - 真实持仓: ${meta.realCount}个`);
    console.log(`  - 总计: ${meta.totalCount}个\n`);

    console.log(`📋 持仓列表:`);
    positions.forEach((pos, index) => {
      const tag = pos.isDemo ? '[演示]' : '[真实]';
      console.log(`  ${index + 1}. ${tag} ${pos.symbol} - ${pos.symbolName}`);
      console.log(`     数量: ${pos.totalQuantity} | 成本: ¥${pos.avgCost.toFixed(2)} | 市值: ¥${pos.marketValue.toFixed(2)}`);
      console.log(`     浮动盈亏: ¥${pos.unrealizedProfit.toFixed(2)} (${pos.unrealizedProfitPercent.toFixed(2)}%)`);
      console.log('');
    });

    console.log('✅ 测试完成');
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

testPositionsAPI();
