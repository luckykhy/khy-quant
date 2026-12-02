/**
 * 测试详实分析报告
 */

const mlAgentService = require('../src/services/mlAgentService');

console.log('========================================');
console.log('测试详实分析报告');
console.log('========================================\n');

// 模拟股票数据
const stockData = {
  close: 3500.50,
  price: 3500.50,
  ma5: 3520.30,
  ma10: 3510.20,
  ma20: 3480.10,
  ma60: 3450.00,
  rsi: 65.23,
  macd: 0.0234,
  macd_signal: 0.0198,
  volume: 1250000,
  turnover_rate: 2.5
};

console.log('输入数据:');
console.log(JSON.stringify(stockData, null, 2));
console.log('\n');

// 获取默认分析
const analysis = mlAgentService.getDefaultAnalysis(stockData);

console.log('========================================');
console.log('市场分析师 (随机森林)');
console.log('========================================\n');
console.log('Analysis字段长度:', analysis.market_analyst.analysis.length);
console.log('\n完整内容:\n');
console.log(analysis.market_analyst.analysis);
console.log('\n');

console.log('========================================');
console.log('关键发现:');
console.log('========================================');
analysis.market_analyst.keyFindings.forEach((finding, index) => {
  console.log(`${index + 1}. ${finding}`);
});
console.log('\n');

console.log('========================================');
console.log('技术分析师 (XGBoost)');
console.log('========================================\n');
console.log('Analysis字段长度:', analysis.technical_analyst.analysis.length);
console.log('\n前500字符:\n');
console.log(analysis.technical_analyst.analysis.substring(0, 500));
console.log('\n...(省略)\n');

console.log('========================================');
console.log('测试完成');
console.log('========================================');
console.log('如果看到详实的分析内容,说明后端代码正常');
console.log('如果前端显示简单,可能是:');
console.log('1. 后端服务没有重启');
console.log('2. 浏览器缓存问题');
console.log('3. 前端显示有截断');
