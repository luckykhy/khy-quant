/**
 * 测试API返回的数据结构
 */

const mlAgentService = require('../src/services/mlAgentService');
const freeStockDataService = require('../src/services/freeStockDataService');

async function testAPIResponse() {
  console.log('========================================');
  console.log('测试API返回数据结构');
  console.log('========================================\n');

  try {
    // 模拟获取股票数据
    console.log('[1/3] 获取股票数据...');
    const stockData = await freeStockDataService.getStockData('sh000300');
    stockData.stock_code = 'sh000300';
    console.log('✓ 股票数据获取成功\n');

    // 使用ML模型预测
    console.log('[2/3] ML模型预测...');
    const mlPredictions = await mlAgentService.predictAll(stockData);
    console.log('✓ ML预测完成\n');

    // 格式化预测结果
    console.log('[3/3] 格式化结果...');
    const formattedResult = mlAgentService.formatPredictions(mlPredictions, 'sh000300');
    console.log('✓ 格式化完成\n');

    // 显示返回的数据结构
    console.log('========================================');
    console.log('API返回的数据结构:');
    console.log('========================================\n');
    
    console.log('字段名:', Object.keys(formattedResult));
    console.log('\n是否包含 agentResults:', 'agentResults' in formattedResult);
    console.log('是否包含 analysisResults:', 'analysisResults' in formattedResult);
    
    if (formattedResult.agentResults) {
      console.log('\nagentResults 数量:', formattedResult.agentResults.length);
      console.log('\n第一个智能体:');
      const firstAgent = formattedResult.agentResults[0];
      console.log('- agentId:', firstAgent.agentId);
      console.log('- agentName:', firstAgent.agentName);
      console.log('- algorithm:', firstAgent.algorithm);
      console.log('- analysis 长度:', firstAgent.analysis.length);
      console.log('- analysis 前100字符:');
      console.log(firstAgent.analysis.substring(0, 100));
      console.log('...\n');
    }

    // 模拟API响应
    const apiResponse = {
      success: true,
      data: formattedResult,
      message: 'ML智能体分析完成',
      isMLPowered: formattedResult.isMLPowered
    };

    console.log('========================================');
    console.log('完整API响应结构:');
    console.log('========================================');
    console.log(JSON.stringify(apiResponse, null, 2).substring(0, 500));
    console.log('...(省略)\n');

    console.log('========================================');
    console.log('测试结论:');
    console.log('========================================');
    if (formattedResult.agentResults && formattedResult.agentResults.length > 0) {
      const analysis = formattedResult.agentResults[0].analysis;
      if (analysis.includes('【分析算法】') && analysis.length > 1000) {
        console.log('✅ 后端返回详实的分析报告');
        console.log('✅ 字段名是 agentResults');
        console.log('✅ analysis 长度:', analysis.length);
        console.log('\n如果前端还是显示简单版本,说明:');
        console.log('1. 前端代码没有正确读取 agentResults');
        console.log('2. 或者前端缓存没有清除');
        console.log('3. 或者Vite热更新没有生效');
      } else {
        console.log('❌ 后端返回的是简单版本');
        console.log('analysis 内容:', analysis);
      }
    } else {
      console.log('❌ 没有找到 agentResults');
    }

  } catch (error) {
    console.error('测试失败:', error.message);
    console.error(error.stack);
  }
}

testAPIResponse();
