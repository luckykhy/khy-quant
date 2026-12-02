/**
 * 测试小K智能对话功能
 */

const axios = require('axios');

// 模拟分析结果
const mockAnalysisContext = {
  stockCode: 'sh000300',
  recommendation: '持有',
  confidence: 75,
  summary: '基于6个智能体的综合分析，sh000300展现出稳健的投资特征。技术面显示震荡整理，基本面保持稳定。',
  agentResults: [
    {
      agentId: 'market',
      agentName: '市场分析师',
      score: '7.5',
      analysis: '技术面分析显示，当前处于震荡整理阶段。MACD指标显示多空力量均衡，RSI处于中性区域。建议观望为主。',
      keyFindings: ['MACD零轴附近震荡', 'RSI中性区域', '成交量温和']
    },
    {
      agentId: 'fundamentals',
      agentName: '基本面分析师',
      score: '8.0',
      analysis: '基本面分析显示，估值处于合理区间。市盈率15倍左右，低于历史平均水平。成分股整体盈利稳定。',
      keyFindings: ['估值合理', '盈利稳定', '行业配置均衡']
    },
    {
      agentId: 'risk',
      agentName: '风险分析师',
      score: '7.0',
      analysis: '风险评估显示，当前风险等级为中等。主要风险来自市场波动和政策不确定性。建议控制仓位，设置止损。',
      keyFindings: ['市场波动风险', '政策不确定性', '建议控制仓位']
    }
  ],
  stockData: {
    name: '沪深300',
    price: 3850.25,
    latestPrice: 3850.25,
    change: 13.45,
    changePercent: 0.35,
    volume: 125000000,
    amount: 48500000000,
    high: 3865.50,
    low: 3842.10,
    open: 3845.80,
    close: 3836.80
  }
};

// 测试问题列表
const testQuestions = [
  '你好',
  '这只股票风险大吗？',
  '技术指标怎么样？',
  '现在适合买入吗？',
  '应该如何操作？',
  '基本面分析如何？'
];

async function testAIChat() {
  console.log('🤖 开始测试小K智能对话功能\n');
  console.log('=' .repeat(60));
  
  for (let i = 0; i < testQuestions.length; i++) {
    const question = testQuestions[i];
    console.log(`\n📝 问题 ${i + 1}/${testQuestions.length}: ${question}`);
    console.log('-'.repeat(60));
    
    try {
      const response = await axios.post('http://localhost:8080/api/ai/chat', {
        stockCode: 'sh000300',
        analysisContext: mockAnalysisContext,
        question: question,
        tokens: null, // 不使用Token，测试本地模式
        useLocalModel: true
      }, {
        timeout: 10000
      });
      
      if (response.data.success) {
        console.log(`\n💬 小K回答：\n${response.data.answer}`);
        console.log(`\n📊 模型：${response.data.model}`);
        if (response.data.confidence) {
          console.log(`📈 置信度：${(response.data.confidence * 100).toFixed(0)}%`);
        }
      } else {
        console.log(`❌ 错误：${response.data.message}`);
      }
    } catch (error) {
      console.log(`❌ 请求失败：${error.message}`);
      if (error.code === 'ECONNREFUSED') {
        console.log('\n⚠️ 后端服务未启动，请先运行：');
        console.log('   cd backend && node server.js');
        break;
      }
    }
    
    // 等待一下，避免请求过快
    if (i < testQuestions.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ 测试完成！');
  console.log('\n💡 提示：');
  console.log('1. 以上测试使用的是本地智能规则引擎');
  console.log('2. 配置AI Token后可获得更智能的对话体验');
  console.log('3. 在前端界面点击"Token管理"配置AI密钥');
  console.log('4. 支持OpenAI、Claude、Gemini、文心一言等多个AI提供商');
}

// 运行测试
testAIChat().catch(error => {
  console.error('测试失败:', error);
  process.exit(1);
});
