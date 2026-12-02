/**
 * 测试小K智能对话功能（包含完整真实数据）
 */

const axios = require('axios');

// 模拟完整的分析结果（包含真实股票数据）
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
      analysis: '技术面分析显示，当前处于震荡整理阶段。MACD指标显示多空力量均衡，RSI处于中性区域(52.3)。5日均线(3845)与10日均线(3838)形成金叉，短期有支撑。成交量较前期略有放大，显示市场参与度提升。建议观望为主，等待突破信号。',
      keyFindings: ['MACD零轴附近震荡', 'RSI中性区域(52.3)', '成交量温和放大', '均线系统多头排列']
    },
    {
      agentId: 'fundamentals',
      agentName: '基本面分析师',
      score: '8.0',
      analysis: '基本面分析显示，估值处于合理区间。当前市盈率15.2倍，低于历史平均水平(18倍)。成分股整体盈利稳定，ROE维持在12%以上。行业配置均衡，金融、消费、科技占比合理。宏观经济数据向好，政策环境友好。',
      keyFindings: ['估值合理(PE 15.2)', '盈利稳定(ROE 12%+)', '行业配置均衡', '政策环境友好']
    },
    {
      agentId: 'risk',
      agentName: '风险分析师',
      score: '7.0',
      analysis: '风险评估显示，当前风险等级为中等。主要风险来自：1)市场波动风险-近期波动率上升至18%；2)政策不确定性-关注货币政策变化；3)外部环境-国际市场波动可能传导。建议控制仓位在50%以内，设置止损位在-8%。',
      keyFindings: ['市场波动风险(波动率18%)', '政策不确定性', '建议仓位≤50%', '止损位-8%']
    }
  ],
  // 完整的股票数据
  stockData: {
    name: '沪深300',
    price: 3850.25,
    latestPrice: 3850.25,
    change: 13.45,
    changePercent: 0.35,
    volume: 125000000,  // 1.25亿手
    amount: 48500000000,  // 485亿元
    high: 3865.50,
    low: 3842.10,
    open: 3845.80,
    close: 3836.80,
    // 额外的技术指标数据
    ma5: 3845.20,
    ma10: 3838.50,
    ma20: 3825.30,
    macd: 2.35,
    dif: 5.20,
    dea: 2.85,
    rsi: 52.3,
    kdj_k: 65.8,
    kdj_d: 62.3,
    kdj_j: 72.8
  }
};

// 测试问题列表
const testQuestions = [
  '你好',
  '这只股票风险大吗？',
  '技术指标怎么样？',
  '现在适合买入吗？',
  '应该如何操作？',
  '基本面分析如何？',
  '成交量怎么样？',
  '止损位设在哪里？'
];

async function testAIChatWithData() {
  console.log('🤖 开始测试小K智能对话功能（包含真实数据）\n');
  console.log('📊 测试数据：');
  console.log(`   股票代码：${mockAnalysisContext.stockCode}`);
  console.log(`   当前价格：${mockAnalysisContext.stockData.price}元`);
  console.log(`   涨跌幅：${mockAnalysisContext.stockData.changePercent}%`);
  console.log(`   成交量：${(mockAnalysisContext.stockData.volume / 100000000).toFixed(2)}亿手`);
  console.log(`   成交额：${(mockAnalysisContext.stockData.amount / 100000000).toFixed(2)}亿元`);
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
        if (response.data.source) {
          console.log(`🔗 数据源：${response.data.source}`);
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
  console.log('\n💡 观察要点：');
  console.log('1. 实时行情数据是否正确显示（价格、涨跌幅、成交量等）');
  console.log('2. 技术指标是否被正确引用（MACD、RSI、KDJ等）');
  console.log('3. 智能体分析结果是否被有效利用');
  console.log('4. 回答是否结合了具体数据进行分析');
  console.log('\n🎯 下一步：');
  console.log('1. 在实际系统中测试（会获取真实的实时数据）');
  console.log('2. 配置AI Token获得更智能的对话体验');
  console.log('3. 尝试更多复杂的问题');
}

// 运行测试
testAIChatWithData().catch(error => {
  console.error('测试失败:', error);
  process.exit(1);
});
