/**
 * 测试失败的数据源 - 获取详细错误信息
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const comprehensiveDataService = require('../src/services/comprehensiveDataService');

async function testFailedSources() {
  console.log('════════════════════════════════════════════════════════════');
  console.log('测试失败的数据源 - 详细错误信息');
  console.log('════════════════════════════════════════════════════════════\n');

  const testCases = [
    {
      name: 'KHYShare增强模拟数据',
      method: 'fetchFromKHYShare',
      symbol: '000300',
      instrumentInfo: { type: 'index', market: 'CN', exchange: 'SSE' }
    },
    {
      name: 'AKShare',
      method: 'fetchFromAKShare',
      symbol: '000300',
      instrumentInfo: { type: 'index', market: 'CN', exchange: 'SSE' }
    },
    {
      name: 'EFinance',
      method: 'fetchFromEFinance',
      symbol: '000300',
      instrumentInfo: { type: 'index', market: 'CN', exchange: 'SSE' }
    }
  ];

  for (const testCase of testCases) {
    console.log(`\n[测试] ${testCase.name}`);
    console.log('─'.repeat(60));
    
    try {
      console.log(`调用方法: comprehensiveDataService.${testCase.method}()`);
      console.log(`标的: ${testCase.symbol}`);
      console.log(`类型: ${testCase.instrumentInfo.type}`);
      console.log('');
      
      const result = await comprehensiveDataService[testCase.method](
        testCase.symbol,
        testCase.instrumentInfo,
        {
          period: 'daily',
          count: 100
        }
      );
      
      console.log(`\n✅ ${testCase.name} 调用成功`);
      console.log(`数据源: ${result.source}`);
      console.log(`K线数量: ${result.kline?.length || 0}`);
      
      if (result.kline && result.kline.length > 0) {
        const latest = result.kline[result.kline.length - 1];
        console.log(`最新数据: 时间=${latest.time}, 收盘=${latest.close}`);
      } else {
        console.log(`⚠️ 返回了空K线数据`);
      }
      
    } catch (error) {
      console.log(`\n❌ ${testCase.name} 调用失败`);
      console.log(`错误类型: ${error.constructor.name}`);
      console.log(`错误信息: ${error.message}`);
      console.log(`\n完整堆栈:`);
      console.log(error.stack);
    }
  }
  
  console.log('\n════════════════════════════════════════════════════════════');
  console.log('测试完成');
  console.log('════════════════════════════════════════════════════════════');
}

testFailedSources().catch(error => {
  console.error('测试脚本执行失败:', error);
  process.exit(1);
});
