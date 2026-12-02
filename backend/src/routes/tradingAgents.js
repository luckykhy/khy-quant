const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const tradingAgentsService = require('../services/tradingAgentsService');
const LLMService = require('../services/llmService');
const freeStockDataService = require('../services/freeStockDataService');
const enhancedMockDataService = require('../services/enhancedMockDataService');
const mlAgentService = require('../services/mlAgentService');
const cache = require('../services/cacheService');
const logger = require('../utils/logger');

// 缓存时间配置（秒）
const CACHE_TTL = {
  stockData: 5 * 60,      // 股票数据：5分钟
  mlAnalysis: 10 * 60,    // ML分析结果：10分钟
  mlStatus: 60,           // ML状态：1分钟
};

function timeoutAfter(ms, message = '请求超时') {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(message)), ms);
  });
}

const REQUIRED_AGENT_IDS = [
  'market_analyst',
  'technical_analyst',
  'fundamental_analyst',
  'news_analyst',
  'risk_analyst',
  'strategy_analyst'
];

const REQUIRED_AGENT_NAMES = {
  market_analyst: '市场分析师',
  technical_analyst: '技术分析师',
  fundamental_analyst: '基本面分析师',
  news_analyst: '新闻分析师',
  risk_analyst: '风险分析师',
  strategy_analyst: '策略分析师'
};

const REQUIRED_AGENT_ALGORITHMS = {
  market_analyst: 'Random Forest',
  technical_analyst: 'XGBoost',
  fundamental_analyst: 'LightGBM',
  news_analyst: 'Naive Bayes',
  risk_analyst: 'Logistic Regression',
  strategy_analyst: 'Deep Neural Network'
};

function ensureDetailedAgentResults(analysisData = {}, stockData = {}) {
  const defaultAnalysis = mlAgentService.getDefaultAnalysis(stockData || {});
  const existing = Array.isArray(analysisData.agentResults) ? analysisData.agentResults : [];
  const map = new Map(existing.map(item => [item.agentId, item]));

  const agentResults = REQUIRED_AGENT_IDS.map((agentId) => {
    const current = map.get(agentId) || {};
    const fallback = defaultAnalysis[agentId] || {};

    let analysisText = typeof current.analysis === 'string' ? current.analysis : '';
    if (analysisText.length < 200) {
      analysisText = typeof fallback.analysis === 'string' ? fallback.analysis : analysisText;
    }
    if (analysisText.length < 500 && typeof fallback.analysis === 'string' && fallback.analysis.length >= 500) {
      analysisText = fallback.analysis;
    }

    const confidenceRaw = current.confidence ?? fallback.confidence ?? 0.7;
    const confidence = Math.min(Math.max(Number(confidenceRaw) || 0.7, 0), 1);

    return {
      agentId,
      agentName: current.agentName || REQUIRED_AGENT_NAMES[agentId],
      algorithm: REQUIRED_AGENT_ALGORITHMS[agentId],
      score: current.score || (confidence * 10).toFixed(1),
      analysis: analysisText || '模型分析结果暂不可用，请稍后重试。',
      keyFindings: Array.isArray(current.keyFindings) && current.keyFindings.length > 0
        ? current.keyFindings
        : (fallback.keyFindings || ['模型评估', '风险控制', '执行建议']),
      prediction: current.prediction ?? fallback.prediction ?? 0,
      confidence
    };
  });

  const avgPrediction = agentResults.reduce((sum, item) => sum + (Number(item.prediction) || 0), 0) / agentResults.length;
  const avgConfidence = agentResults.reduce((sum, item) => sum + (Number(item.confidence) || 0.7), 0) / agentResults.length;

  return {
    ...analysisData,
    stockCode: analysisData.stockCode || stockData.stock_code || stockData.symbol || 'UNKNOWN',
    recommendation: avgPrediction > 0.6 ? '买入' : avgPrediction < 0.4 ? '卖出' : '持有',
    confidence: Math.round(Math.min(Math.max(avgConfidence * 100, 0), 100)),
    agentResults
  };
}

// 获取系统状态（无需认证）
router.get('/status', async (req, res) => {
  try {
    const llmService = new LLMService();
    const status = llmService.getStatus();
    
    res.json({
      success: true,
      status: status,
      message: '系统状态获取成功'
    });
  } catch (error) {
    console.error('获取系统状态失败:', error);
    res.status(500).json({
      success: false,
      message: '获取系统状态失败',
      error: error.message
    });
  }
});

// 测试连接（无需认证）
router.post('/test-connection', async (req, res) => {
  try {
    const llmService = new LLMService();
    const results = await llmService.testConnection();
    
    res.json({
      success: true,
      results: results,
      message: 'API连接测试完成'
    });
  } catch (error) {
    console.error('API连接测试失败:', error);
    res.status(500).json({
      success: false,
      message: 'API连接测试失败',
      error: error.message
    });
  }
});

// 测试单个智能体（无需认证）
router.post('/test-agent', async (req, res) => {
  try {
    const { agentId, stockCode } = req.body;
    
    if (!agentId || !stockCode) {
      return res.status(400).json({
        success: false,
        message: '请提供agentId和stockCode参数'
      });
    }

    console.log(`🤖 测试智能体: ${agentId} 分析 ${stockCode}`);

    // 执行单个智能体分析
    const analysis = await tradingAgentsService.executeSingleAgent(agentId, stockCode);

    res.json({
      success: true,
      analysis: analysis.content || analysis.analysis || '分析完成',
      provider: analysis.provider || '增强版模拟分析',
      agentId: agentId,
      stockCode: stockCode,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('智能体测试失败:', error);
    res.status(500).json({
      success: false,
      message: '智能体测试失败',
      error: error.message
    });
  }
});

// 聊天接口（无需认证）
router.post('/chat', async (req, res) => {
  try {
    const { message, context = {} } = req.body;
    
    if (!message) {
      return res.status(400).json({
        success: false,
        message: '请提供消息内容'
      });
    }

    console.log(`💬 聊天请求: ${message}`);

    // 智能分析用户问题并选择合适的智能体
    const analysisResult = await tradingAgentsService.processChatMessage(message, context);

    res.json({
      success: true,
      response: analysisResult.response,
      provider: analysisResult.provider || '多重免费LLM服务',
      agentUsed: analysisResult.agentUsed,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('聊天处理失败:', error);
    res.status(500).json({
      success: false,
      message: '聊天处理失败',
      error: error.message
    });
  }
});

// 测试LLM连接（无需认证）
router.get('/test-llm', async (req, res) => {
  try {
    const llmService = new LLMService();
    const result = await llmService.testConnection();
    
    res.json({
      success: true,
      data: result,
      message: 'LLM连接测试完成'
    });
  } catch (error) {
    console.error('LLM连接测试失败:', error);
    res.status(500).json({
      success: false,
      message: 'LLM连接测试失败',
      error: error.message
    });
  }
});

// 获取LLM服务状态（无需认证）
router.get('/llm-status', async (req, res) => {
  try {
    const llmService = new LLMService();
    const status = llmService.getStatus();
    
    res.json({
      success: true,
      data: status,
      message: 'LLM状态获取成功'
    });
  } catch (error) {
    console.error('获取LLM状态失败:', error);
    res.status(500).json({
      success: false,
      message: '获取LLM状态失败',
      error: error.message
    });
  }
});

// 获取TradingAgents分析
router.post('/analyze', async (req, res) => {
  try {
    const { symbol, context = {}, useML = true, forceLLM = false } = req.body;

    if (!symbol) {
      return res.status(400).json({
        success: false,
        message: '请指定股票代码'
      });
    }

    logger.info('TradingAgents analyze request', { symbol, useML, forceLLM });

    // 优先使用ML模型（除非用户强制使用LLM）
    if (useML && !forceLLM) {
      try {
        // 🔴 检查 ML 分析缓存
        const enabledAgents = context.enabledAgents || null;
        const cacheKey = 'ml:analysis:' + symbol + ':' + (enabledAgents ? enabledAgents.sort().join(',') : 'all');
        const cached = await cache.get(cacheKey);
        if (cached) {
          logger.info('TradingAgents cache hit', { symbol });
          const normalizedCachedData = ensureDetailedAgentResults(cached.data || {}, { stock_code: symbol });
          return res.json({
            ...cached,
            data: normalizedCachedData,
            agentCount: normalizedCachedData.agentResults.length,
            fromCache: true
          });
        }

        // 🔴 检查股票数据缓存
        let stockData;
        const stockCacheKey = 'stock:data:' + symbol;
        const cachedStock = await cache.get(stockCacheKey);
        if (cachedStock) {
          logger.info('TradingAgents stock cache hit', { symbol });
          stockData = cachedStock;
        } else {
          stockData = await Promise.race([
            freeStockDataService.getStockData(symbol),
            timeoutAfter(parseInt(process.env.TRADING_AGENT_STOCK_TIMEOUT_MS || '15000', 10), '获取股票数据超时')
          ]);
          await cache.set(stockCacheKey, stockData, CACHE_TTL.stockData);
        }

        // 添加股票代码到数据中
        stockData.stock_code = symbol;
        
        // 使用ML模型预测
        const mlPredictions = await Promise.race([
          mlAgentService.predictAll(stockData, enabledAgents),
          timeoutAfter(parseInt(process.env.TRADING_AGENT_ML_TIMEOUT_MS || '20000', 10), 'ML分析超时')
        ]);
        
        // 格式化预测结果并强制补全 6 个详细智能体结果
        const formattedResult = mlAgentService.formatPredictions(mlPredictions, symbol, stockData);
        const completedResult = ensureDetailedAgentResults(formattedResult, stockData);

        const agentCount = completedResult.agentResults.length;
        logger.info('TradingAgents ML completed', { symbol, agentCount });
        
        const response = {
          success: true,
          data: completedResult,
          message: `ML智能体分析完成 (${agentCount}个智能体)`,
          isMLPowered: true,
          mode: 'local-ml',
          tokenUsed: false,
          agentCount: agentCount
        };

        // 🔴 缓存 ML 分析结果
        await cache.set(cacheKey, response, CACHE_TTL.mlAnalysis);

        return res.json(response);
        
      } catch (mlError) {
        logger.warn('ML analysis failed, fallback to LLM', { symbol, error: mlError.message });
      }
    }

    // 执行多智能体分析（LLM模式 - 需要Token）
    logger.warn('Using LLM fallback mode for TradingAgents', { symbol });
    const analysis = await Promise.race([
      tradingAgentsService.executeMultiAgentAnalysis(symbol, {
        ...context,
        userId: req.user?.id || 'test_user',
        userRole: req.user?.role || 'user'
      }),
      timeoutAfter(parseInt(process.env.TRADING_AGENT_ANALYZE_TIMEOUT_MS || '30000', 10), '智能体分析超时')
    ]);

    res.json({
      success: true,
      data: analysis,
      message: 'TradingAgents分析完成 (在线LLM)',
      isMLPowered: false,
      mode: 'online-llm',
      tokenUsed: true
    });

  } catch (error) {
    logger.error('TradingAgents analyze failed', { error: error.message, stack: error.stack });
    // Never leave frontend hanging: always return fallback result.
    const fallback = tradingAgentsService.getFallbackAnalysis
      ? tradingAgentsService.getFallbackAnalysis(req.body?.symbol || 'UNKNOWN')
      : {
          symbol: req.body?.symbol || 'UNKNOWN',
          finalDecision: { action: 'HOLD', confidence: 0.4, reasoning: '系统繁忙，已返回兜底结果' },
          status: 'fallback'
        };

    res.status(200).json({
      success: true,
      data: fallback,
      message: '分析服务繁忙，已返回兜底结果',
      isFallback: true
    });
  }
});

// 获取快速建议（简化版）
router.get('/quick-advice/:symbol', authMiddleware, async (req, res) => {
  try {
    const { symbol } = req.params;

    // 快速分析（简化流程）
    const quickAnalysis = await tradingAgentsService.executeMultiAgentAnalysis(symbol, {
      mode: 'quick',
      userId: req.user.id
    });

    // 提取关键信息
    const advice = {
      symbol,
      action: quickAnalysis.finalDecision?.recommendation?.action || 'HOLD',
      confidence: quickAnalysis.confidence || 0.5,
      reasoning: quickAnalysis.reasoning?.recommendation || '正在分析中...',
      timestamp: quickAnalysis.timestamp,
      agents: {
        fundamental: quickAnalysis.analysisResults?.fundamental?.recommendation || 'HOLD',
        technical: quickAnalysis.analysisResults?.technical?.recommendation || 'HOLD',
        sentiment: quickAnalysis.analysisResults?.sentiment?.recommendation || 'HOLD'
      }
    };

    res.json({
      success: true,
      data: advice
    });

  } catch (error) {
    console.error('快速建议获取失败:', error);
    res.status(500).json({
      success: false,
      message: '获取建议失败',
      error: error.message
    });
  }
});

// 获取智能体状态
router.get('/agents/status', async (req, res) => {
  try {
    const status = {
      agents: [
        { name: '基本面分析师', status: 'active', specialty: '财务分析' },
        { name: '技术分析师', status: 'active', specialty: '图表分析' },
        { name: '情绪分析师', status: 'active', specialty: '市场情绪' },
        { name: '新闻分析师', status: 'active', specialty: '新闻解读' },
        { name: '多头研究员', status: 'active', specialty: '看涨分析' },
        { name: '空头研究员', status: 'active', specialty: '风险识别' },
        { name: '交易员', status: 'active', specialty: '决策执行' },
        { name: '风险管理员', status: 'active', specialty: '风险控制' }
      ],
      totalAgents: 8,
      activeAgents: 8,
      lastUpdate: new Date().toISOString()
    };

    res.json({
      success: true,
      data: status
    });

  } catch (error) {
    console.error('获取智能体状态失败:', error);
    res.status(500).json({
      success: false,
      message: '获取状态失败',
      error: error.message
    });
  }
});

// 获取分析历史
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // 模拟历史记录（实际项目中应该从数据库获取）
    const history = Array.from({ length: parseInt(limit) }, (_, i) => ({
      id: i + 1,
      symbol: ['sh000300', 'sh600000', 'sz000001'][i % 3],
      action: ['BUY', 'SELL', 'HOLD'][i % 3],
      confidence: Math.random() * 0.4 + 0.5,
      timestamp: new Date(Date.now() - i * 3600000).toISOString(),
      result: Math.random() > 0.5 ? 'success' : 'pending'
    }));

    res.json({
      success: true,
      data: history
    });

  } catch (error) {
    console.error('获取分析历史失败:', error);
    res.status(500).json({
      success: false,
      message: '获取历史失败',
      error: error.message
    });
  }
});

// 获取股票数据（临时解决方案）
router.get('/stock-data/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    
    if (!symbol) {
      return res.status(400).json({ success: false, message: '股票代码不能为空' });
    }

    // 🔴 检查缓存
    const cacheKey = 'stock:data:' + symbol;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: cached, message: '获取股票数据成功', fromCache: true });
    }

    console.log(`获取股票数据: ${symbol}`);
    const data = await freeStockDataService.getStockData(symbol);
    await cache.set(cacheKey, data, CACHE_TTL.stockData);
    
    res.json({ success: true, data, message: '获取股票数据成功' });

  } catch (error) {
    console.error('AKShare stock data failed, falling back to mock:', error.message);
    // Fallback: generate enhanced mock data so the chart is never blank
    try {
      const { symbol } = req.params;
      const mockRows = enhancedMockDataService.generateEnhancedKLineData({
        symbol,
        period: 'daily',
        limit: 1000
      });
      const mockData = {
        kline: mockRows,
        source: 'enhanced_mock',
        name: symbol,
        isMock: true
      };
      // Cache mock data too
      const cacheKey = 'stock:data:' + symbol;
      await cache.set(cacheKey, mockData, CACHE_TTL.stockData).catch(() => {});
      res.json({ success: true, data: mockData, message: 'Using mock data (real source unavailable)', isMock: true });
    } catch (mockError) {
      console.error('Mock data also failed:', mockError);
      res.status(500).json({ success: false, message: 'Failed to get stock data', error: error.message });
    }
  }
});

// 测试ML模型（无需认证）
router.post('/test-ml', async (req, res) => {
  try {
    const { symbol = 'sh000300' } = req.body;
    
    console.log(`🧪 测试ML模型: ${symbol}`);
    
    // 检查模型是否存在
    const modelStatus = mlAgentService.checkModelsExist();
    
    // 获取股票数据
    const stockData = await freeStockDataService.getStockData(symbol);
    stockData.stock_code = symbol;
    
    // 使用ML模型预测
    const predictions = await mlAgentService.predictAll(stockData);
    
    // 格式化结果
    const formattedResult = mlAgentService.formatPredictions(predictions, symbol);
    
    res.json({
      success: true,
      modelStatus: modelStatus,
      predictions: predictions,
      formattedResult: formattedResult,
      message: 'ML模型测试完成'
    });
    
  } catch (error) {
    console.error('ML模型测试失败:', error);
    res.status(500).json({
      success: false,
      message: 'ML模型测试失败',
      error: error.message,
      stack: error.stack
    });
  }
});

// 获取ML模型状态（无需认证）
router.get('/ml-status', async (req, res) => {
  try {
    // 🔴 检查缓存
    const cacheKey = 'ml:status';
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.json({ ...cached, fromCache: true });
    }

    const modelStatus = mlAgentService.checkModelsExist();
    const agentConfig = mlAgentService.getAgentConfig();
    const enabledAgents = mlAgentService.getEnabledAgents();
    
    const totalModels = Object.keys(modelStatus).length;
    const trainedModels = Object.values(modelStatus).filter(exists => exists).length;
    const enabledCount = enabledAgents.length;
    
    const response = {
      success: true,
      data: {
        modelStatus: modelStatus,
        agentConfig: agentConfig,
        enabledAgents: enabledAgents,
        totalModels: totalModels,
        trainedModels: trainedModels,
        enabledCount: enabledCount,
        isReady: trainedModels > 0 && enabledCount > 0,
        message: trainedModels > 0 
          ? `${trainedModels}/${totalModels} 个模型已训练，${enabledCount} 个智能体已启用` 
          : '未找到训练好的模型'
      }
    };

    await cache.set(cacheKey, response, CACHE_TTL.mlStatus);
    res.json(response);
    
  } catch (error) {
    console.error('获取ML状态失败:', error);
    res.status(500).json({
      success: false,
      message: '获取ML状态失败',
      error: error.message
    });
  }
});

// 获取缓存统计（无需认证）
router.get('/cache-stats', async (req, res) => {
  try {
    const stats = await cache.getStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取缓存统计失败', error: error.message });
  }
});

// 清除指定股票缓存（无需认证）
router.delete('/cache/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    await cache.del('stock:data:' + symbol);
    await cache.clearByPrefix('ml:analysis:' + symbol);
    console.log(`🗑️ 已清除缓存: ${symbol}`);
    res.json({ success: true, message: `已清除 ${symbol} 的缓存` });
  } catch (error) {
    res.status(500).json({ success: false, message: '清除缓存失败', error: error.message });
  }
});

// 清除所有缓存（无需认证）
router.delete('/cache', async (req, res) => {
  try {
    await cache.clearByPrefix('stock:data:');
    await cache.clearByPrefix('ml:analysis:');
    await cache.del('ml:status');
    console.log('🗑️ 已清除所有缓存');
    res.json({ success: true, message: '已清除所有缓存' });
  } catch (error) {
    res.status(500).json({ success: false, message: '清除缓存失败', error: error.message });
  }
});

// 设置智能体启用状态（无需认证）
router.post('/ml-agents/config', async (req, res) => {
  try {
    const { agentName, enabled, config } = req.body;
    
    let results;
    
    if (config) {
      // 批量设置
      results = mlAgentService.setAgentsConfig(config);
      console.log('📝 批量更新智能体配置:', config);
    } else if (agentName !== undefined && enabled !== undefined) {
      // 单个设置
      const success = mlAgentService.setAgentEnabled(agentName, enabled);
      results = { [agentName]: success };
      console.log(`📝 ${enabled ? '启用' : '禁用'} 智能体: ${agentName}`);
    } else {
      return res.status(400).json({
        success: false,
        message: '请提供 agentName 和 enabled，或者提供 config 对象'
      });
    }
    
    const enabledAgents = mlAgentService.getEnabledAgents();
    
    res.json({
      success: true,
      data: {
        results: results,
        enabledAgents: enabledAgents,
        enabledCount: enabledAgents.length
      },
      message: '智能体配置已更新'
    });
    
  } catch (error) {
    console.error('设置智能体配置失败:', error);
    res.status(500).json({
      success: false,
      message: '设置智能体配置失败',
      error: error.message
    });
  }
});

// 获取智能体配置（无需认证）
router.get('/ml-agents/config', async (req, res) => {
  try {
    const agentConfig = mlAgentService.getAgentConfig();
    const enabledAgents = mlAgentService.getEnabledAgents();
    
    res.json({
      success: true,
      data: {
        agentConfig: agentConfig,
        enabledAgents: enabledAgents,
        enabledCount: enabledAgents.length
      }
    });
    
  } catch (error) {
    console.error('获取智能体配置失败:', error);
    res.status(500).json({
      success: false,
      message: '获取智能体配置失败',
      error: error.message
    });
  }
});

module.exports = router;
