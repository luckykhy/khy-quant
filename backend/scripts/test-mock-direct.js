/**
 * 直接测试增强模拟数据生成
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const comprehensiveDataService = require('../src/services/comprehensiveDataService');

async function testMockData() {
  console.log('════════════════════════════════════════════════════════════');
  console.log('直接测试增强模拟数据生成');
  console.log('════════════════════════════════════════════════════════════\n');

  const testCases = [
    {
      name: '沪深300指数',
      symbol: '000300',
      instrumentInfo: { 
        type: 'index', 
        market: 'CN', 
        exchange: 'SSE',
        name: '沪深300'
      }
    },
    {
      name: '上证指数',
      symbol: '000001',
      instrumentInfo: { 
        type: 'index', 
        market: 'CN', 
        exchange: 'SSE',
        name: '上证指数'
      }
    }
  ];

  for (const testCase of testCases) {
    console.log(`\n[测试] ${testCase.name}`);
    console.log('─'.repeat(60));
    console.log(`标的: ${testCase.symbol}`);
    console.log(`类型: ${testCase.instrumentInfo.type}`);
    
    try {
      const startTime = Date.now();
      
      const result = await comprehensiveDataService.generateComprehensiveMockData(
        testCase.symbol,
        testCase.instrumentInfo,
        {
          period: 'daily',
          count: 100
        }
      );
      
      const responseTime = Date.now() - startTime;
      
      console.log(`\n✅ ${testCase.name} 成功 (${responseTime}ms)`);
      console.log(`数据源: ${result.source}`);
      console.log(`K线数量: ${result.kline?.length || 0}`);
      console.log(`数据质量: ${result.dataQuality}`);
      console.log(`是否混合: ${result.isHybrid}`);
      
      if (result.dataComposition) {
        console.log(`数据组成:`);
        console.log(`  - API数据: ${result.dataComposition.api}条`);
        console.log(`  - 数据库数据: ${result.dataComposition.database}条`);
        console.log(`  - 模拟数据: ${result.dataComposition.simulated}条`);
        console.log(`  - 总计: ${result.dataComposition.total}条`);
      }
      
      if (result.kline && result.kline.length > 0) {
        const latest = result.kline[result.kline.length - 1];
        console.log(`最新数据: 时间=${latest.time}, 收盘=${latest.close}`);
      }
      
    } catch (error) {
      console.log(`\n❌ ${testCase.name} 失败`);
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

testMockData().catch(error => {
  console.error('测试脚本执行失败:', error);
  process.exit(1);
});
