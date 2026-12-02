/**
 * 测试小K智能对话功能（使用真实股票数据）
 * 这个测试会从后端API获取真实的股票数据
 */

const axios = require('axios');

// 测试问题列表
const testQuestions = [
  '你好',
  '这只股票风险大吗？',
  '技术指标怎么样？',
  '现在适合买入吗？',
  '成交量怎么样？',
  '基本面分析如何？'
];

async function testAIChatWithRealData() {
  console.log('🤖 开始测试小K智能对话功能（使用真实股票数据）\n');
  
  const stockCode = 'sh000300'; // 沪深300
  
  try {
    // 步骤1：获取真实的股票数据
    console.log('📊 步骤1：获取真实股票数据...');
    console.log('=' .repeat(60));
    
    let stockData = null;
    let analysisContext = null;
    
    // 尝试从综合数据服务获取
    try {
      const dataResponse = await axios.get(`http://localhost:8080/api/comprehensive-data/${stockCode}`, {
        timeout: 10000
      });
      
      if (dataResponse.data.success && dataResponse.data.data) {
        const data = dataResponse.data.data;
        
        // 提取股票数据
        stockData = {
          name: data.name || '沪深300',
          price: data.latestPrice || data.price || 0,
          latestPrice: data.latestPrice || data.price || 0,
          change: data.change || 0,
          changePercent: data.changePercent || data.pct_change || 0,
          volume: data.volume || data.vol || 0,
          amount: data.amount || data.turnover || 0,
          high: data.high || data.high_price || 0,
          low: data.low || data.low_price || 0,
          open: data.open || data.open_price || 0,
          close: data.close || data.close_price || 0,
          // 技术指标
          ma5: data.ma5 || 0,
          ma10: data.ma10 || 0,
          ma20: data.ma20 || 0,
          macd: data.macd || 0,
          dif: data.dif || 0,
          dea: data.dea || 0,
          rsi: data.rsi || 0,
          kdj_k: data.kdj_k || 0,
          kdj_d: data.kdj_d || 0,
          kdj_j: data.kdj_j || 0
        };
        
        console.log('✅ 成功获取真实股票数据：');
        console.log(`   股票名称：${stockData.name}`);
        console.log(`   当前价格：${stockData.price}元`);
        console.log(`   涨跌幅：${stockData.changePercent}%`);
        console.log(`   成交量：${(stockData.volume / 100000000).toFixed(2)}亿手`);
        console.log(`   成交额：${(stockData.amount / 100000000).toFixed(2)}亿元`);
        
        // 构建分析上下文
        analysisContext = {
          stockCode: stockCode,
          recommendation: '持有',
          confidence: 75,
          summary: `基于实时数据分析，${stockData.name}当前价格${stockData.price}元，${stockData.changePercent > 0 ? '上涨' : '下跌'}${Math.abs(stockData.changePercent)}%。`,
          agentResults: [
            {
              agentId: 'market',
              agentName: '市场分析师',
              score: '7.5',
              analysis: `技术面分析显示，当前处于${stockData.changePercent > 0 ? '上涨' : '下跌'}趋势。价格${stockData.price}元，成交量${(stockData.volume / 100000000).toFixed(2)}亿手，显示市场参与度${stockData.volume > 100000000 ? '较高' : '一般'}。`,
              keyFindings: ['价格波动正常', '成交量适中', '技术指标稳定']
            },
            {
              agentId: 'fundamentals',
              agentName: '基本面分析师',
              score: '8.0',
              analysis: '基本面分析显示，估值处于合理区间。',
              keyFindings: ['估值合理', '盈利稳定', '行业配置均衡']
            },
            {
              agentId: 'risk',
              agentName: '风险分析师',
              score: '7.0',
              analysis: '风险评估显示，当前风险等级为中等。',
              keyFindings: ['市场波动风险', '政策不确定性', '建议仓位≤50%']
            }
          ],
          stockData: stockData // 传递真实股票数据
        };
      }
    } catch (error) {
      console.log('⚠️ 无法获取真实数据，使用模拟数据:', error.message);
    }
    
    // 如果没有获取到真实数据，使用模拟数据
    if (!stockData) {
      console.log('⚠️ 使用模拟数据进行测试');
      stockData = {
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
        close: 3836.80,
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
      };
      
      analysisContext = {
        stockCode: stockCode,
        recommendation: '持有',
        confidence: 75,
        summary: `基于模拟数据分析，${stockData.name}当前价格${stockData.price}元。`,
        agentResults: [
          {
            agentId: 'market',
            agentName: '市场分析师',
            score: '7.5',
            analysis: '技术面分析显示，当前处于震荡整理阶段。',
            keyFindings: ['MACD零轴附近震荡', 'RSI中性区域', '成交量温和放大']
          },
          {
            agentId: 'fundamentals',
            agentName: '基本面分析师',
            score: '8.0',
            analysis: '基本面分析显示，估值处于合理区间。',
            keyFindings: ['估值合理', '盈利稳定', '行业配置均衡']
          },
          {
            agentId: 'risk',
            agentName: '风险分析师',
            score: '7.0',
            analysis: '风险评估显示，当前风险等级为中等。',
            keyFindings: ['市场波动风险', '政策不确定性', '建议仓位≤50%']
          }
        ],
        stockData: stockData
      };
    }
    
    console.log('=' .repeat(60));
    console.log('\n📝 步骤2：测试小K对话功能');
    console.log('=' .repeat(60));
    
    // 步骤2：测试对话功能
    for (let i = 0; i < testQuestions.length; i++) {
      const question = testQuestions[i];
      console.log(`\n📝 问题 ${i + 1}/${testQuestions.length}: ${question}`);
      console.log('-'.repeat(60));
      
      try {
        const response = await axios.post('http://localhost:8080/api/ai/chat', {
          stockCode: stockCode,
          analysisContext: analysisContext,
          question: question,
          tokens: null,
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
    console.log('\n💡 观察要点：');
    console.log('1. 实时行情数据是否正确显示（价格、涨跌幅、成交量等）');
    console.log('2. 技术指标是否被正确引用（MACD、RSI、KDJ等）');
    console.log('3. 智能体分析结果是否被有效利用');
    console.log('4. 回答是否结合了具体数据进行分析');
    console.log('\n🎯 下一步：');
    console.log('1. 在实际系统中测试（会获取真实的实时数据）');
    console.log('2. 配置AI Token获得更智能的对话体验');
    console.log('3. 尝试更多复杂的问题');
    console.log('='.repeat(60));
    
  } catch (error) {
    console.error('测试失败:', error);
    process.exit(1);
  }
}

// 运行测试
testAIChatWithRealData().catch(error => {
  console.error('测试失败:', error);
  process.exit(1);
});
