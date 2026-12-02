/**
 * 直接测试comprehensiveDataService的fetch方法
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const comprehensiveDataService = require('../src/services/comprehensiveDataService');

async function testFetchMethods() {
  console.log('════════════════════════════════════════════════════════════');
  console.log('直接测试comprehensiveDataService的fetch方法');
  console.log('════════════════════════════════════════════════════════════\n');

  const testCases = [
    {
      name: 'KHYShare增强模拟数据',
      method: 'fetchFromKHYShare',
      symbol: '000300',
      instrumentInfo: { type: 'index', market: 'CN', exchange: 'SSE' }
    },
    {
      name: 'AKShare真实数据',
      method: 'fetchFromAKShare',
      symbol: '000300',
      instrumentInfo: { type: 'index', market: 'CN', exchange: 'SSE' }
    }
  ];

  for (const testCase of testCases) {
    console.log(`\n[测试] ${testCase.name}`);
    console.log('─'.repeat(60));
    console.log(`方法: ${testCase.method}`);
    console.log(`标的: ${testCase.symbol}`);
    console.log(`类型: ${testCase.instrumentInfo.type}`);
    
    try {
      const startTime = Date.now();
      
      const result = await comprehensiveDataService[testCase.method](
        testCase.symbol,
        testCase.instrumentInfo,
        {
          period: 'daily',
          count: 100
        }
      );
      
      const responseTime = Date.now() - startTime;
      
      console.log(`\n✅ 测试成功 (${responseTime}ms)`);
      console.log(`数据源: ${result.source}`);
      console.log(`K线数量: ${result.kline?.length || 0}`);
      console.log(`是否预定义: ${result.isPredefined || false}`);
      console.log(`数据质量: ${result.dataQuality}`);
      
      if (result.kline && result.kline.length > 0) {
        const latest = result.kline[result.kline.length - 1];
        console.log(`最新数据: 时间=${latest.time}, 收盘=${latest.close}`);
      }
      
    } catch (error) {
      console.log(`\n❌ 测试失败`);
      console.log(`错误: ${error.message}`);
      console.log(`堆栈:`, error.stack);
    }
  }
  
  console.log('\n════════════════════════════════════════════════════════════');
  console.log('测试完成');
  console.log('════════════════════════════════════════════════════════════');
}

// 运行测试
testFetchMethods().catch(error => {
  console.error('测试脚本执行失败:', error);
  process.exit(1);
});
