/**
 * 直接测试KHYShare服务
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const pythonDataSourceService = require('../src/services/pythonDataSourceService');

async function testKHYShare() {
  console.log('════════════════════════════════════════════════════════════');
  console.log('直接测试KHYShare服务');
  console.log('════════════════════════════════════════════════════════════\n');

  const testCases = [
    {
      name: 'KHYShare实时数据',
      symbol: '000300',
      options: { period: 'daily', useHistory: false }
    },
    {
      name: 'KHYShare历史数据',
      symbol: '000300',
      options: { period: 'daily', useHistory: true }
    }
  ];

  for (const testCase of testCases) {
    console.log(`\n[测试] ${testCase.name}`);
    console.log('─'.repeat(60));
    console.log(`标的: ${testCase.symbol}`);
    console.log(`选项:`, testCase.options);
    
    try {
      const result = await pythonDataSourceService.getKlineFromKHYShare(
        testCase.symbol,
        testCase.options
      );
      
      console.log(`\n✅ ${testCase.name} 成功`);
      console.log(`数据源: ${result.source}`);
      console.log(`K线数量: ${result.kline?.length || 0}`);
      console.log(`标的名称: ${result.name}`);
      
      if (result.kline && result.kline.length > 0) {
        const latest = result.kline[result.kline.length - 1];
        console.log(`最新数据: 时间=${latest.time}, 收盘=${latest.close}`);
      }
      
    } catch (error) {
      console.log(`\n❌ ${testCase.name} 失败`);
      console.log(`错误: ${error.message}`);
      console.log(`\n完整堆栈:`);
      console.log(error.stack);
    }
  }
  
  console.log('\n════════════════════════════════════════════════════════════');
  console.log('测试完成');
  console.log('════════════════════════════════════════════════════════════');
}

testKHYShare().catch(error => {
  console.error('测试脚本执行失败:', error);
  process.exit(1);
});
