/**
 * 测试详实报告修复
 * 验证后端返回的agentId和前端期望的ID是否匹配
 */

const mlAgentService = require('../src/services/mlAgentService');

console.log('========================================');
console.log('测试详实报告修复');
console.log('========================================\n');

// 模拟股票数据
const stockData = {
  close: 3500,
  price: 3500,
  ma5: 3480,
  ma10: 3460,
  ma20: 3450,
  ma60: 3400,
  rsi: 55,
  macd: 0.5,
  macd_signal: 0.3,
  volume: 1000000,
  turnover_rate: 2.5
};

console.log('1. 测试getDefaultAnalysis方法...\n');
const defaultAnalysis = mlAgentService.getDefaultAnalysis(stockData);

console.log('返回的智能体ID:');
for (const agentId in defaultAnalysis) {
  console.log(`  - ${agentId}`);
}
console.log();

console.log('2. 测试formatDefaultPredictions方法...\n');
const formatted = mlAgentService.formatDefaultPredictions('sh000300');

console.log('返回的agentResults:');
formatted.agentResults.forEach(result => {
  console.log(`  - agentId: ${result.agentId}`);
  console.log(`    agentName: ${result.agentName}`);
  console.log(`    algorithm: ${result.algorithm}`);
  console.log(`    analysis长度: ${result.analysis.length}字符`);
  console.log();
});

console.log('3. 前端期望的ID格式:');
const frontendIds = ['market', 'fundamentals', 'news', 'risk', 'strategy'];
console.log(`  ${frontendIds.join(', ')}\n`);

console.log('4. ID映射关系:');
const backendToFrontendIdMap = {
  'market_analyst': 'market',
  'technical_analyst': 'market',
  'fundamental_analyst': 'fundamentals',
  'news_analyst': 'news',
  'risk_analyst': 'risk',
  'strategy_analyst': 'strategy'
};

for (const [backendId, frontendId] of Object.entries(backendToFrontendIdMap)) {
  console.log(`  ${backendId} → ${frontendId}`);
}
console.log();

console.log('5. 验证市场分析师的详实报告:');
const marketAnalyst = formatted.agentResults.find(r => r.agentId === 'market_analyst');
if (marketAnalyst) {
  console.log(`  ✓ 找到market_analyst`);
  console.log(`  ✓ 分析报告长度: ${marketAnalyst.analysis.length}字符`);
  console.log(`  ✓ 包含【分析算法】: ${marketAnalyst.analysis.includes('【分析算法】')}`);
  console.log(`  ✓ 包含【一、特征工程】: ${marketAnalyst.analysis.includes('【一、特征工程】')}`);
  console.log(`  ✓ 包含【二、模型配置】: ${marketAnalyst.analysis.includes('【二、模型配置】')}`);
  console.log(`  ✓ 包含【三、特征重要性】: ${marketAnalyst.analysis.includes('【三、特征重要性】')}`);
  console.log(`  ✓ 包含【四、模型预测表现】: ${marketAnalyst.analysis.includes('【四、模型预测表现】')}`);
  console.log(`  ✓ 包含【五、综合分析结论】: ${marketAnalyst.analysis.includes('【五、综合分析结论】')}`);
  console.log(`  ✓ 包含【六、投资建议】: ${marketAnalyst.analysis.includes('【六、投资建议】')}`);
} else {
  console.log(`  ✗ 未找到market_analyst`);
}
console.log();

console.log('========================================');
console.log('测试完成');
console.log('========================================');
