/**
 * 测试训练好的ML模型
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3000/api/trading-agents';

async function testMLStatus() {
  console.log('📊 检查ML模型状态...\n');
  
  try {
    const response = await axios.get(`${API_BASE}/ml-status`);
    
    if (response.data.success) {
      const { modelStatus, totalModels, trainedModels, message } = response.data.data;
      
      console.log(`✅ ${message}\n`);
      console.log('模型状态:');
      
      for (const [agent, exists] of Object.entries(modelStatus)) {
        const status = exists ? '✅ 已训练' : '❌ 未训练';
        console.log(`  ${agent}: ${status}`);
      }
      
      console.log(`\n总计: ${trainedModels}/${totalModels} 个模型已训练\n`);
      
      return trainedModels > 0;
    } else {
      console.error('❌ 获取模型状态失败:', response.data.message);
      return false;
    }
  } catch (error) {
    console.error('❌ 请求失败:', error.message);
    return false;
  }
}

async function testMLPrediction(symbol = 'sh000300') {
  console.log(`🧪 测试ML模型预测: ${symbol}\n`);
  
  try {
    const response = await axios.post(`${API_BASE}/test-ml`, {
      symbol: symbol
    });
    
    if (response.data.success) {
      const { modelStatus, formattedResult } = response.data;
      
      console.log('✅ ML模型预测成功!\n');
      
      console.log('📈 分析结果:');
      console.log(`  股票代码: ${formattedResult.stockCode}`);
      console.log(`  投资建议: ${formattedResult.recommendation}`);
      console.log(`  置信度: ${formattedResult.confidence}%`);
      console.log(`  综合评分: ${formattedResult.summary}\n`);
      
      console.log('🤖 智能体分析:');
      formattedResult.agentResults.forEach(agent => {
        console.log(`\n  ${agent.agentName}:`);
        console.log(`    评分: ${agent.score}/10`);
        console.log(`    预测: ${agent.prediction === 1 ? '看涨' : '看跌'}`);
        console.log(`    置信度: ${(agent.confidence * 100).toFixed(0)}%`);
        console.log(`    分析: ${agent.analysis}`);
        if (agent.keyFindings && agent.keyFindings.length > 0) {
          console.log(`    关键发现:`);
          agent.keyFindings.forEach(finding => {
            console.log(`      - ${finding}`);
          });
        }
      });
      
      console.log(`\n💡 ML驱动: ${formattedResult.isMLPowered ? '是' : '否'}\n`);
      
      return true;
    } else {
      console.error('❌ ML预测失败:', response.data.message);
      return false;
    }
  } catch (error) {
    console.error('❌ 请求失败:', error.message);
    if (error.response) {
      console.error('错误详情:', error.response.data);
    }
    return false;
  }
}

async function testMLAnalysis(symbol = 'sh000300') {
  console.log(`🚀 测试完整ML分析: ${symbol}\n`);
  
  try {
    const response = await axios.post(`${API_BASE}/analyze`, {
      symbol: symbol,
      useML: true
    });
    
    if (response.data.success) {
      const { data, isMLPowered } = response.data;
      
      console.log('✅ 分析完成!\n');
      console.log(`ML驱动: ${isMLPowered ? '是' : '否'}\n`);
      
      console.log('📊 分析结果:');
      console.log(`  股票代码: ${data.stockCode}`);
      console.log(`  投资建议: ${data.recommendation}`);
      console.log(`  置信度: ${data.confidence}%`);
      console.log(`  总结: ${data.summary}\n`);
      
      if (data.agentResults && data.agentResults.length > 0) {
        console.log(`🤖 ${data.agentResults.length}个智能体参与分析\n`);
      }
      
      return true;
    } else {
      console.error('❌ 分析失败:', response.data.message);
      return false;
    }
  } catch (error) {
    console.error('❌ 请求失败:', error.message);
    if (error.response) {
      console.error('错误详情:', error.response.data);
    }
    return false;
  }
}

async function runTests() {
  console.log('╔════════════════════════════════════════╗');
  console.log('║   🧪 ML模型测试套件                   ║');
  console.log('╚════════════════════════════════════════╝\n');
  
  // 测试1: 检查模型状态
  console.log('【测试1】检查ML模型状态');
  console.log('─'.repeat(50));
  const hasModels = await testMLStatus();
  
  if (!hasModels) {
    console.log('\n⚠️ 未找到训练好的模型！');
    console.log('请先运行训练脚本:');
    console.log('  .\\一键训练智能体.bat\n');
    return;
  }
  
  // 测试2: 测试ML预测
  console.log('\n【测试2】测试ML模型预测');
  console.log('─'.repeat(50));
  await testMLPrediction('sh000300');
  
  // 测试3: 测试完整分析
  console.log('\n【测试3】测试完整ML分析');
  console.log('─'.repeat(50));
  await testMLAnalysis('sh000300');
  
  // 测试4: 测试其他股票
  console.log('\n【测试4】测试其他股票');
  console.log('─'.repeat(50));
  await testMLPrediction('sh600519');
  
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║   ✅ 测试完成！                       ║');
  console.log('╚════════════════════════════════════════╝\n');
  
  console.log('💡 下一步:');
  console.log('  1. 在前端测试: 打开交易页面，点击"小K"图标');
  console.log('  2. 输入股票代码，点击"开始分析"');
  console.log('  3. 查看ML智能体的分析结果\n');
}

// 运行测试
runTests().catch(error => {
  console.error('测试失败:', error);
  process.exit(1);
});
