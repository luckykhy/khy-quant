const express = require('express');
const router = express.Router();
const { Sequelize } = require('sequelize');
const { Strategy } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const strategyEngine = require('../services/strategyEngine');
const intelligentAdapter = require('../services/intelligentStrategyAdapter');
const mockDataService = require('../services/marketDataService');
const marketDataService = require('../services/marketDataService');
const { Op } = Sequelize;

// 智能分析策略代码 (无需认证，供前端调用)
router.post('/analyze', async (req, res) => {
  try {
    const { code, name = '', description = '' } = req.body;
    
    if (!code || !code.trim()) {
      return res.status(400).json({
        success: false,
        message: '策略代码不能为空'
      });
    }

    console.log('🔍 开始智能分析策略代码...');
    console.log('代码长度:', code.length);
    console.log('策略名称:', name);
    
    // 使用智能适配器分析代码
    const result = intelligentAdapter.intelligentCreateStrategy(code, name, description);
    
    console.log('✅ 智能分析完成');
    console.log('检测语言:', result.analysis.detectedLanguage.language);
    console.log('检测类型:', result.analysis.detectedType.type);
    console.log('置信度:', result.analysis.confidence);
    
    res.json({
      success: true,
      data: result,
      message: '智能分析完成'
    });
  } catch (error) {
    console.error('❌ 智能分析失败:', error);
    res.status(500).json({
      success: false,
      message: '智能分析失败: ' + error.message
    });
  }
});

// 获取策略模板 (无需认证，供前端调用)
router.get('/templates', async (req, res) => {
  try {
    console.log('📋 获取策略模板列表');
    
    // 模拟策略模板数据
    const templates = [
      {
        id: 1,
        name: 'MACD动量策略',
        description: '基于MACD指标的金叉死叉交易策略',
        type: 'momentum',
        language: 'javascript',
        codeStyle: 'standard_function',
        code: `// MACD动量策略
function strategy(data, params) {
  const signals = [];
  const fastPeriod = params.fastPeriod || 12;
  const slowPeriod = params.slowPeriod || 26;
  const signalPeriod = params.signalPeriod || 9;

  // 计算EMA
  function calculateEMA(prices, period) {
    const ema = [];
    const multiplier = 2 / (period + 1);
    ema[0] = prices[0];
    for (let i = 1; i < prices.length; i++) {
      ema[i] = (prices[i] * multiplier) + (ema[i - 1] * (1 - multiplier));
    }
    return ema;
  }

  const closePrices = data.map(candle => candle.close);
  const emaFast = calculateEMA(closePrices, fastPeriod);
  const emaSlow = calculateEMA(closePrices, slowPeriod);
  const macdLine = emaFast.map((fast, i) => fast - emaSlow[i]);
  const signalLine = calculateEMA(macdLine, signalPeriod);

  for (let i = slowPeriod; i < data.length; i++) {
    if (macdLine[i] > signalLine[i] && macdLine[i-1] <= signalLine[i-1]) {
      signals.push({
        type: 'buy',
        index: i,
        price: data[i].close,
        reason: 'MACD金叉买入信号'
      });
    } else if (macdLine[i] < signalLine[i] && macdLine[i-1] >= signalLine[i-1]) {
      signals.push({
        type: 'sell',
        index: i,
        price: data[i].close,
        reason: 'MACD死叉卖出信号'
      });
    } else {
      signals.push({type: 'hold', index: i});
    }
  }

  return signals;
}`,
        params: { fastPeriod: 12, slowPeriod: 26, signalPeriod: 9 },
        tags: ['MACD', '动量', '金叉', '死叉'],
        category: 'technical',
        difficulty: 'intermediate'
      },
      {
        id: 2,
        name: 'RSI超买超卖策略',
        description: '基于RSI指标的超买超卖交易策略',
        type: 'mean_reversion',
        language: 'javascript',
        codeStyle: 'standard_function',
        code: `// RSI超买超卖策略
function strategy(data, params) {
  const signals = [];
  const period = params.period || 14;
  const overbought = params.overbought || 70;
  const oversold = params.oversold || 30;
  
  // 计算RSI
  const gains = [];
  const losses = [];
  
  for (let i = 1; i < data.length; i++) {
    const change = data[i].close - data[i-1].close;
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? -change : 0);
  }
  
  for (let i = period; i < data.length; i++) {
    const avgGain = gains.slice(i - period, i).reduce((a, b) => a + b) / period;
    const avgLoss = losses.slice(i - period, i).reduce((a, b) => a + b) / period;
    const rs = avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));
    
    if (rsi < oversold) {
      signals.push({
        type: 'buy',
        index: i,
        price: data[i].close,
        reason: \`RSI超卖买入信号 (RSI: \${rsi.toFixed(1)})\`
      });
    } else if (rsi > overbought) {
      signals.push({
        type: 'sell',
        index: i,
        price: data[i].close,
        reason: \`RSI超买卖出信号 (RSI: \${rsi.toFixed(1)})\`
      });
    } else {
      signals.push({type: 'hold', index: i});
    }
  }
  
  return signals;
}`,
        params: { period: 14, overbought: 70, oversold: 30 },
        tags: ['RSI', '超买', '超卖', '均值回归'],
        category: 'technical',
        difficulty: 'beginner'
      },
      {
        id: 3,
        name: '双均线策略',
        description: '基于快慢均线交叉的趋势跟踪策略',
        type: 'trend',
        language: 'javascript',
        codeStyle: 'standard_function',
        code: `// 双均线策略
function strategy(data, params) {
  const signals = [];
  const fastPeriod = params.fastPeriod || 5;
  const slowPeriod = params.slowPeriod || 20;
  
  for (let i = slowPeriod; i < data.length; i++) {
    const fastMA = data.slice(i - fastPeriod, i).reduce((sum, candle) => sum + candle.close, 0) / fastPeriod;
    const slowMA = data.slice(i - slowPeriod, i).reduce((sum, candle) => sum + candle.close, 0) / slowPeriod;
    const prevFastMA = data.slice(i - fastPeriod - 1, i - 1).reduce((sum, candle) => sum + candle.close, 0) / fastPeriod;
    const prevSlowMA = data.slice(i - slowPeriod - 1, i - 1).reduce((sum, candle) => sum + candle.close, 0) / slowPeriod;
    
    if (fastMA > slowMA && prevFastMA <= prevSlowMA) {
      signals.push({
        type: 'buy',
        index: i,
        price: data[i].close,
        reason: '快线上穿慢线买入'
      });
    } else if (fastMA < slowMA && prevFastMA >= prevSlowMA) {
      signals.push({
        type: 'sell',
        index: i,
        price: data[i].close,
        reason: '快线下穿慢线卖出'
      });
    } else {
      signals.push({type: 'hold', index: i});
    }
  }
  
  return signals;
}`,
        params: { fastPeriod: 5, slowPeriod: 20 },
        tags: ['均线', '趋势', '金叉', '死叉'],
        category: 'technical',
        difficulty: 'beginner'
      },
      {
        id: 4,
        name: '双均线交叉策略',
        description: '基于快慢均线金叉死叉的趋势跟踪策略',
        type: 'tdx_ma_cross',
        language: 'tdx',
        codeStyle: 'tdx_formula',
        code: `// 双均线交叉策略
MA5:=MA(CLOSE,5);
MA20:=MA(CLOSE,20);

// 金叉买入
多入:CROSS(MA5,MA20);

// 死叉卖出
空出:CROSS(MA20,MA5);`,
        params: { 
          shortPeriod: 5, 
          longPeriod: 20 
        },
        parameters: { 
          shortPeriod: 5, 
          longPeriod: 20 
        },
        tags: ['通达信', '均线', '金叉', '死叉'],
        category: 'tdx',
        difficulty: 'beginner'
      },
      {
        id: 5,
        name: 'KDJ指标策略',
        description: '基于KDJ指标的超买超卖交易策略',
        type: 'tdx_kdj',
        language: 'tdx',
        codeStyle: 'tdx_formula',
        code: `// KDJ指标策略
N:=9;
M1:=3;
M2:=3;

RSV:=(CLOSE-LLV(LOW,N))/(HHV(HIGH,N)-LLV(LOW,N))*100;
K:=SMA(RSV,M1,1);
D:=SMA(K,M2,1);
J:=3*K-2*D;

// 超卖买入
多入:CROSS(J,20);

// 超买卖出
空出:CROSS(80,J);`,
        params: { 
          N: 9, 
          M1: 3, 
          M2: 3,
          oversold: 20,
          overbought: 80
        },
        parameters: { 
          N: 9, 
          M1: 3, 
          M2: 3,
          oversold: 20,
          overbought: 80
        },
        tags: ['通达信', 'KDJ', '超买', '超卖'],
        category: 'tdx',
        difficulty: 'beginner'
      },
      {
        id: 6,
        name: '布林带策略',
        description: '基于布林带上下轨突破的交易策略',
        type: 'tdx_boll',
        language: 'tdx',
        codeStyle: 'tdx_formula',
        code: `// 布林带策略
N:=20;
P:=2;

MID:=MA(CLOSE,N);
UPPER:=MID+P*STD(CLOSE,N);
LOWER:=MID-P*STD(CLOSE,N);

// 突破下轨买入
多入:CROSS(CLOSE,LOWER);

// 突破上轨卖出
空出:CROSS(CLOSE,UPPER);`,
        params: { 
          N: 20, 
          P: 2 
        },
        parameters: { 
          N: 20, 
          P: 2 
        },
        tags: ['通达信', '布林带', '突破'],
        category: 'tdx',
        difficulty: 'intermediate'
      }
    ];
    
    // 🔥 调试：输出ID 4-6的params
    console.log('🔍 模板ID 4-6的params:');
    templates.filter(t => [4,5,6].includes(t.id)).forEach(t => {
      console.log(`  ID ${t.id}: params=`, JSON.stringify(t.params), ', parameters=', JSON.stringify(t.parameters));
    });
    
    // 🔥 强制设置params（临时测试）
    templates.forEach(t => {
      if (t.id === 4 && (!t.params || Object.keys(t.params).length === 0)) {
        console.log('⚠️ ID 4的params为空，强制设置');
        t.params = { shortPeriod: 5, longPeriod: 20 };
        t.parameters = { shortPeriod: 5, longPeriod: 20 };
      }
      if (t.id === 5 && (!t.params || Object.keys(t.params).length === 0)) {
        console.log('⚠️ ID 5的params为空，强制设置');
        t.params = { N: 9, M1: 3, M2: 3, oversold: 20, overbought: 80 };
        t.parameters = { N: 9, M1: 3, M2: 3, oversold: 20, overbought: 80 };
      }
      if (t.id === 6 && (!t.params || Object.keys(t.params).length === 0)) {
        console.log('⚠️ ID 6的params为空，强制设置');
        t.params = { N: 20, P: 2 };
        t.parameters = { N: 20, P: 2 };
      }
    });
    
    res.json({
      success: true,
      data: templates,
      message: '策略模板获取成功'
    });
    
  } catch (error) {
    console.error('❌ 获取策略模板失败:', error);
    res.status(500).json({
      success: false,
      message: '获取策略模板失败: ' + error.message
    });
  }
});

// 执行策略（无需认证，供前端智能策略选择器调用）
router.post('/strategies/:strategyType/execute', async (req, res) => {
  try {
    const { strategyType } = req.params;
    const { symbol = 'sh000300', startDate, endDate } = req.body;

    console.log('🚀 执行策略类型:', strategyType, '标的:', symbol);
    console.log('📝 strategyType类型:', typeof strategyType, '是否为数字:', /^\d+$/.test(strategyType));

    // 🔥 首先定义策略模板（必须在使用前定义）
    const strategyTemplates = {
      'momentum-macd': {
        name: 'MACD动量策略',
        type: 'momentum',
        code: `// MACD动量策略
function strategy(data, params) {
  const signals = [];
  const fastPeriod = params.fastPeriod || 12;
  const slowPeriod = params.slowPeriod || 26;
  const signalPeriod = params.signalPeriod || 9;

  // 计算EMA
  function calculateEMA(prices, period) {
    const ema = [];
    const multiplier = 2 / (period + 1);
    ema[0] = prices[0];
    for (let i = 1; i < prices.length; i++) {
      ema[i] = (prices[i] * multiplier) + (ema[i - 1] * (1 - multiplier));
    }
    return ema;
  }

  const closePrices = data.map(candle => candle.close);
  const emaFast = calculateEMA(closePrices, fastPeriod);
  const emaSlow = calculateEMA(closePrices, slowPeriod);
  const macdLine = emaFast.map((fast, i) => fast - emaSlow[i]);
  const signalLine = calculateEMA(macdLine, signalPeriod);

  for (let i = slowPeriod; i < data.length; i++) {
    if (macdLine[i] > signalLine[i] && macdLine[i-1] <= signalLine[i-1]) {
      signals.push({
        type: 'buy',
        index: i,
        price: data[i].close,
        time: data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400,
        timestamp: (data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400) * 1000,
        reason: 'MACD金叉买入信号'
      });
    } else if (macdLine[i] < signalLine[i] && macdLine[i-1] >= signalLine[i-1]) {
      signals.push({
        type: 'sell',
        index: i,
        price: data[i].close,
        time: data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400,
        timestamp: (data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400) * 1000,
        reason: 'MACD死叉卖出信号'
      });
    }
  }

  return signals;
}`,
        parameters: { fastPeriod: 12, slowPeriod: 26, signalPeriod: 9 }
      },
      'trend-ma': {
        name: '指数趋势跟踪策略',
        type: 'trend',
        code: `// 指数趋势跟踪策略
function strategy(data, params) {
  const signals = [];
  const shortPeriod = params.shortPeriod || 5;
  const longPeriod = params.longPeriod || 20;
  
  for (let i = longPeriod; i < data.length; i++) {
    const shortMA = data.slice(i - shortPeriod, i).reduce((sum, candle) => sum + candle.close, 0) / shortPeriod;
    const longMA = data.slice(i - longPeriod, i).reduce((sum, candle) => sum + candle.close, 0) / longPeriod;
    const prevShortMA = data.slice(i - shortPeriod - 1, i - 1).reduce((sum, candle) => sum + candle.close, 0) / shortPeriod;
    const prevLongMA = data.slice(i - longPeriod - 1, i - 1).reduce((sum, candle) => sum + candle.close, 0) / longPeriod;

    if (shortMA > longMA && prevShortMA <= prevLongMA) {
      signals.push({
        type: 'buy',
        index: i,
        price: data[i].close,
        time: data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400,
        timestamp: (data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400) * 1000,
        reason: '趋势金叉买入信号'
      });
    } else if (shortMA < longMA && prevShortMA >= prevLongMA) {
      signals.push({
        type: 'sell',
        index: i,
        price: data[i].close,
        time: data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400,
        timestamp: (data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400) * 1000,
        reason: '趋势死叉卖出信号'
      });
    }
  }
  
  return signals;
}`,
        parameters: { shortPeriod: 5, longPeriod: 20 }
      },
      'mean-reversion-rsi': {
        name: 'RSI超买超卖策略',
        type: 'mean_reversion',
        code: `// RSI超买超卖策略
function strategy(data, params) {
  const signals = [];
  const period = params.period || 14;
  const overbought = params.overbought || 70;
  const oversold = params.oversold || 30;
  
  // 计算RSI
  const gains = [];
  const losses = [];
  
  for (let i = 1; i < data.length; i++) {
    const change = data[i].close - data[i-1].close;
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? -change : 0);
  }
  
  for (let i = period; i < data.length; i++) {
    const avgGain = gains.slice(i - period, i).reduce((a, b) => a + b) / period;
    const avgLoss = losses.slice(i - period, i).reduce((a, b) => a + b) / period;
    const rs = avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));
    
    if (rsi < oversold) {
      signals.push({
        type: 'buy',
        index: i,
        price: data[i].close,
        time: data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400,
        timestamp: (data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400) * 1000,
        reason: \`RSI超卖买入信号 (RSI: \${rsi.toFixed(1)})\`
      });
    } else if (rsi > overbought) {
      signals.push({
        type: 'sell',
        index: i,
        price: data[i].close,
        time: data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400,
        timestamp: (data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400) * 1000,
        reason: \`RSI超买卖出信号 (RSI: \${rsi.toFixed(1)})\`
      });
    }
  }
  
  return signals;
}`,
        parameters: { period: 14, overbought: 70, oversold: 30 }
      }
    };

    // 🔥 现在使用strategyTemplates
    let strategyCode, strategyName, strategyParams, strategyType_actual;

    // 如果是数字ID，从数据库查询策略
    if (/^\d+$/.test(strategyType)) {
      console.log('🔍 检测到数字ID，从数据库查询策略...');
      const strategy = await Strategy.findByPk(strategyType);
      
      if (strategy && strategy.code) {
        console.log('✅ 找到数据库策略:', strategy.name);
        strategyCode = strategy.code;
        strategyName = strategy.name;
        strategyParams = strategy.parameters || {};
        strategyType_actual = strategy.type || 'custom';
      } else {
        console.warn('⚠️ 未找到ID为', strategyType, '的策略，使用默认模板');
        // 使用默认模板
        const template = strategyTemplates['momentum-macd'];
        strategyCode = template.code;
        strategyName = template.name;
        strategyParams = template.parameters;
        strategyType_actual = template.type;
      }
    } else {
      // 使用策略模板
      console.log('📋 使用策略模板:', strategyType);
      
      // 🔥 策略类型映射（处理简写和别名）
      const strategyTypeMap = {
        'trend': 'trend-ma',
        'momentum': 'momentum-macd',
        'mean-reversion': 'mean-reversion-rsi',
        'mean_reversion': 'mean-reversion-rsi'
      };
      
      // 如果是简写，转换为完整的策略类型
      const actualStrategyType = strategyTypeMap[strategyType] || strategyType;
      const template = strategyTemplates[actualStrategyType] || strategyTemplates['momentum-macd'];
      
      if (!strategyTemplates[actualStrategyType]) {
        console.warn(`⚠️ 策略类型 "${strategyType}" (映射为 "${actualStrategyType}") 不存在，使用默认的 momentum-macd`);
      }
      
      strategyCode = template.code;
      strategyName = template.name;
      strategyParams = template.parameters;
      strategyType_actual = template.type;
    }
    
    console.log('✅ 策略选择完成:', {
      name: strategyName,
      type: strategyType_actual,
      hasCode: !!strategyCode,
      paramsCount: Object.keys(strategyParams).length
    });
    
    // 生成模拟K线数据
    const klineData = mockDataService.generateMockKLineData(symbol, 60);
    
    console.log('📊 生成K线数据:', klineData.length, '条');
    
    // 执行策略
    const result = await strategyEngine.executeStrategy(
      strategyCode,
      klineData,
      strategyParams,
      'javascript'
    );

    let signals = [];
    let auxiliaryData = {};
    
    if (Array.isArray(result)) {
      signals = result.filter(s => s.type !== 'hold');
    } else if (result && result.signals) {
      signals = result.signals.filter(s => s.type !== 'hold');
      auxiliaryData = result.auxiliaryData || {};
    }

    console.log('✅ 策略执行完成，生成信号:', signals.length, '个');
    console.log('📊 辅助数据:', Object.keys(auxiliaryData).length, '条');

    res.json({
      success: true,
      data: {
        strategy: {
          name: strategyName,
          type: strategyType_actual
        },
        symbol,
        signals,
        auxiliaryData
      }
    });
  } catch (error) {
    console.error('❌ 执行策略失败:', error);
    console.error('错误详情:', {
      message: error.message,
      stack: error.stack,
      strategyType,
      symbol
    });
    res.status(500).json({
      success: false,
      message: '执行策略失败: ' + error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// 回测策略
router.post('/:id/backtest', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { symbol, startDate, endDate, initialCapital = 100000 } = req.body;

    console.log('回测请求参数:', { id, symbol, startDate, endDate, initialCapital });

    if (!symbol) {
      return res.status(400).json({
        success: false,
        message: '请指定交易标的'
      });
    }

    const strategy = await Strategy.findByPk(id);
    if (!strategy) {
      return res.status(404).json({
        success: false,
        message: '策略不存在'
      });
    }

    console.log('策略信息:', {
      id: strategy.id,
      name: strategy.name,
      parameters: strategy.parameters
    });

    // 检查权限
    if (strategy.user_id !== req.user.id && !strategy.isPublic) {
      return res.status(403).json({
        success: false,
        message: '无权访问该策略'
      });
    }

    // 获取K线数据
    let klineData = await marketDataService.getKLineData(symbol, startDate, endDate, 500);
    
    console.log('从数据库获取的K线数据条数:', klineData ? klineData.length : 0);
    
    // 如果数据不足（少于50条），生成模拟数据
    if (!klineData || klineData.length < 50) {
      console.log(`数据不足（${klineData ? klineData.length : 0}条），生成模拟数据...`);
      try {
        klineData = mockDataService.generateMockKLineData(symbol, 100);
        console.log('生成了模拟数据:', klineData.length, '条');
        
        // 验证生成的数据格式
        if (klineData && klineData.length > 0) {
          console.log('模拟数据样本:', {
            open: klineData[0].open,
            high: klineData[0].high,
            low: klineData[0].low,
            close: klineData[0].close,
            volume: klineData[0].volume
          });
        }
      } catch (error) {
        console.error('生成模拟数据失败:', error);
        throw new Error('无法获取足够的K线数据进行回测');
      }
    } else {
      // 转换数据库字段名为策略引擎期望的字段名
      klineData = klineData.map(item => ({
        date: item.timestamp ? new Date(item.timestamp).toISOString().split('T')[0] : null, // 从timestamp生成date
        time: item.timestamp ? new Date(item.timestamp).toISOString().split('T')[0] : null, // 从timestamp生成time
        timestamp: item.timestamp,
        open: parseFloat(item.open_price),
        high: parseFloat(item.high_price),
        low: parseFloat(item.low_price),
        close: parseFloat(item.close_price),
        close_price: parseFloat(item.close_price), // 保留原字段名供策略使用
        volume: parseInt(item.volume)
      }));
      console.log('转换了数据库数据字段名，数据条数:', klineData.length);
      console.log('转换后的数据样本:', klineData[0]);
    }

    // 执行回测
    console.log('开始执行回测...');
    const result = await strategyEngine.backtest(
      strategy.code,
      klineData,
      strategy.parameters,
      initialCapital,
      strategy.language || 'javascript'
    );

    console.log('回测完成，结果:', {
      totalTrades: result.totalTrades,
      totalReturn: result.totalReturn,
      winRate: result.winRate
    });

    res.json({
      success: true,
      data: {
        strategy: {
          id: strategy.id,
          name: strategy.name
        },
        symbol,
        ...result
      }
    });
  } catch (error) {
    console.error('回测策略错误:', error);
    console.error('错误堆栈:', error.stack);
    res.status(500).json({
      success: false,
      message: '回测失败',
      error: error.message
    });
  }
});

// 执行策略（获取交易信号）
router.post('/:id/execute', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { symbol, startDate, endDate } = req.body;

    console.log('执行策略请求参数:', { id, symbol, startDate, endDate });

    if (!symbol) {
      return res.status(400).json({
        success: false,
        message: '请指定交易标的'
      });
    }

    // 🔥 如果id不是数字，说明是策略类型（trend/momentum等），使用策略模板
    let strategy;
    if (/^\d+$/.test(id)) {
      // 数字ID - 从数据库查询
      strategy = await Strategy.findByPk(id);
      if (!strategy) {
        return res.status(404).json({
          success: false,
          message: '策略不存在'
        });
      }
      
      // 检查权限
      if (strategy.user_id !== req.user.id && !strategy.isPublic) {
        return res.status(403).json({
          success: false,
          message: '无权访问该策略'
        });
      }
    } else {
      // 字符串类型 - 使用内置策略模板
      console.log('🔍 使用内置策略模板:', id);
      
      // 策略模板定义
      const strategyTemplates = {
        'momentum': {
          name: 'MACD动量策略',
          type: 'momentum',
          code: `function strategy(data, params) {
            const signals = [];
            const fastPeriod = params.fastPeriod || 12;
            const slowPeriod = params.slowPeriod || 26;
            const signalPeriod = params.signalPeriod || 9;
            
            function calculateEMA(prices, period) {
              const ema = [];
              const multiplier = 2 / (period + 1);
              ema[0] = prices[0];
              for (let i = 1; i < prices.length; i++) {
                ema[i] = (prices[i] * multiplier) + (ema[i - 1] * (1 - multiplier));
              }
              return ema;
            }
            
            const closePrices = data.map(candle => candle.close);
            const emaFast = calculateEMA(closePrices, fastPeriod);
            const emaSlow = calculateEMA(closePrices, slowPeriod);
            const macdLine = emaFast.map((fast, i) => fast - emaSlow[i]);
            const signalLine = calculateEMA(macdLine, signalPeriod);
            
            for (let i = slowPeriod; i < data.length; i++) {
              if (macdLine[i] > signalLine[i] && macdLine[i-1] <= signalLine[i-1]) {
                signals.push({
                  type: 'buy',
                  index: i,
                  price: data[i].close,
                  time: data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400,
                  timestamp: (data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400) * 1000,
                  reason: 'MACD金叉买入信号'
                });
              } else if (macdLine[i] < signalLine[i] && macdLine[i-1] >= signalLine[i-1]) {
                signals.push({
                  type: 'sell',
                  index: i,
                  price: data[i].close,
                  time: data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400,
                  timestamp: (data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400) * 1000,
                  reason: 'MACD死叉卖出信号'
                });
              }
            }
            return signals;
          }`,
          parameters: { fastPeriod: 12, slowPeriod: 26, signalPeriod: 9 }
        },
        'trend': {
          name: '指数趋势跟踪策略',
          type: 'trend',
          code: `function strategy(data, params) {
            const signals = [];
            const shortPeriod = params.shortPeriod || 5;
            const longPeriod = params.longPeriod || 20;
            
            for (let i = longPeriod; i < data.length; i++) {
              const shortMA = data.slice(i - shortPeriod, i).reduce((sum, candle) => sum + candle.close, 0) / shortPeriod;
              const longMA = data.slice(i - longPeriod, i).reduce((sum, candle) => sum + candle.close, 0) / longPeriod;
              const prevShortMA = data.slice(i - shortPeriod - 1, i - 1).reduce((sum, candle) => sum + candle.close, 0) / shortPeriod;
              const prevLongMA = data.slice(i - longPeriod - 1, i - 1).reduce((sum, candle) => sum + candle.close, 0) / longPeriod;
              
              if (shortMA > longMA && prevShortMA <= prevLongMA) {
                signals.push({
                  type: 'buy',
                  index: i,
                  price: data[i].close,
                  time: data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400,
                  timestamp: (data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400) * 1000,
                  reason: '趋势金叉买入信号'
                });
              } else if (shortMA < longMA && prevShortMA >= prevLongMA) {
                signals.push({
                  type: 'sell',
                  index: i,
                  price: data[i].close,
                  time: data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400,
                  timestamp: (data[i].time || Math.floor(Date.now() / 1000) - (data.length - i) * 86400) * 1000,
                  reason: '趋势死叉卖出信号'
                });
              }
            }
            return signals;
          }`,
          parameters: { shortPeriod: 5, longPeriod: 20 }
        }
      };
      
      const template = strategyTemplates[id];
      if (!template) {
        return res.status(404).json({
          success: false,
          message: `未找到策略模板: ${id}`
        });
      }
      
      // 构造策略对象
      strategy = {
        id: id,
        name: template.name,
        type: template.type,
        code: template.code,
        parameters: template.parameters,
        language: 'javascript'
      };
    }

    // 获取K线数据
    let klineData = await marketDataService.getKLineData(symbol, startDate, endDate, 500);
    
    console.log('执行策略 - 从数据库获取的K线数据条数:', klineData ? klineData.length : 0);
    
    if (!klineData || klineData.length < 50) {
      console.log('执行策略 - 数据不足，生成模拟数据...');
      try {
        klineData = mockDataService.generateMockKLineData(symbol, 100);
        console.log('执行策略 - 生成了模拟数据:', klineData.length, '条');
      } catch (error) {
        console.error('执行策略 - 生成模拟数据失败:', error);
        throw new Error('无法获取足够的K线数据');
      }
    } else {
      // 转换数据库字段名为策略引擎期望的字段名
      klineData = klineData.map(item => ({
        date: item.timestamp ? new Date(item.timestamp).toISOString().split('T')[0] : null, // 从timestamp生成date
        time: item.timestamp ? new Date(item.timestamp).toISOString().split('T')[0] : null, // 从timestamp生成time
        timestamp: item.timestamp,
        open: parseFloat(item.open_price),
        high: parseFloat(item.high_price),
        low: parseFloat(item.low_price),
        close: parseFloat(item.close_price),
        close_price: parseFloat(item.close_price), // 保留原字段名供策略使用
        volume: parseInt(item.volume)
      }));
      console.log('执行策略 - 转换了数据库数据字段名，数据条数:', klineData.length);
      console.log('执行策略 - 转换后的数据样本:', klineData[0]);
    }

    // 执行策略
    console.log('开始执行策略获取信号...');
    const result = await strategyEngine.executeStrategy(
      strategy.code,
      klineData,
      strategy.parameters,
      strategy.language || 'javascript'
    );

    console.log('策略执行完成，结果类型:', typeof result);
    console.log('result是否为数组:', Array.isArray(result));
    console.log('result是否为对象:', typeof result === 'object' && result !== null);
    
    let signals = [];
    let auxiliaryData = {};
    
    // 处理不同的返回格式
    if (Array.isArray(result)) {
      // 传统格式：直接返回信号数组
      signals = result;
      auxiliaryData = result.auxiliaryLines || {};
      console.log('检测到传统格式返回值（数组）');
    } else if (result && typeof result === 'object') {
      // 新格式：返回包含signals和auxiliaryData的对象
      signals = result.signals || [];
      auxiliaryData = result.auxiliaryData || {};
      console.log('检测到新格式返回值（对象）');
      console.log('信号数量:', signals.length);
      console.log('辅助数据键:', Object.keys(auxiliaryData));
    } else {
      throw new Error('策略返回格式不正确');
    }

    console.log('最终信号数:', signals.length);
    console.log('signals对象类型:', typeof signals);
    console.log('signals是否为数组:', Array.isArray(signals));
    
    const tradeSignals = signals.filter(s => s.type !== 'hold');
    console.log('交易信号数（非hold）:', tradeSignals.length);

    console.log('最终辅助数据键:', Object.keys(auxiliaryData));
    console.log('最终辅助数据类型:', typeof auxiliaryData);

    res.json({
      success: true,
      data: {
        strategy: {
          id: strategy.id,
          name: strategy.name
        },
        symbol,
        signals: tradeSignals,
        klineData,
        auxiliaryData
      }
    });
  } catch (error) {
    console.error('执行策略错误:', error);
    console.error('错误堆栈:', error.stack);
    res.status(500).json({
      success: false,
      message: '执行策略失败',
      error: error.message
    });
  }
});

// 获取策略列表
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, status, type } = req.query;
    const offset = (page - 1) * pageSize;

    const where = {};
    if (status) where.status = status;
    if (type) where.type = type;

    // 用户只能看到自己的策略和公开策略
    const strategies = await Strategy.findAndCountAll({
      where: {
        [Op.or]: [
          { user_id: req.user.id },
          { isPublic: true }
        ],
        ...where
      },
      limit: parseInt(pageSize),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        list: strategies.rows,
        total: strategies.count,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    console.error('获取策略列表错误:', error);
    res.status(500).json({
      success: false,
      message: '获取策略列表失败',
      error: error.message
    });
  }
});

// 创建策略
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, description, code, type, parameters, isPublic, language } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: '策略名称和代码为必填项'
      });
    }

    const strategy = await Strategy.create({
      user_id: req.user.id,
      name,
      description,
      code,
      type: type || 'trend',
      parameters: parameters || {},
      isPublic: isPublic || false,
      language: language || 'javascript'
    });

    res.status(201).json({
      success: true,
      message: '策略创建成功',
      data: strategy
    });
  } catch (error) {
    console.error('创建策略错误:', error);
    res.status(500).json({
      success: false,
      message: '创建策略失败',
      error: error.message
    });
  }
});

// 获取策略详情
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const strategy = await Strategy.findByPk(id);

    if (!strategy) {
      return res.status(404).json({
        success: false,
        message: '策略不存在'
      });
    }

    // 检查权限
    if (strategy.user_id !== req.user.id && !strategy.isPublic) {
      return res.status(403).json({
        success: false,
        message: '无权访问该策略'
      });
    }

    res.json({
      success: true,
      data: strategy
    });
  } catch (error) {
    console.error('获取策略详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取策略详情失败',
      error: error.message
    });
  }
});

// 更新策略
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const strategy = await Strategy.findByPk(id);

    if (!strategy) {
      return res.status(404).json({
        success: false,
        message: '策略不存在'
      });
    }

    // 检查权限
    if (strategy.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: '无权修改该策略'
      });
    }

    const { name, description, code, type, parameters, status, isPublic, language } = req.body;
    await strategy.update({
      name: name || strategy.name,
      description: description !== undefined ? description : strategy.description,
      code: code || strategy.code,
      type: type || strategy.type,
      parameters: parameters || strategy.parameters,
      status: status || strategy.status,
      isPublic: isPublic !== undefined ? isPublic : strategy.isPublic,
      language: language || strategy.language
    });

    res.json({
      success: true,
      message: '策略更新成功',
      data: strategy
    });
  } catch (error) {
    console.error('更新策略错误:', error);
    res.status(500).json({
      success: false,
      message: '更新策略失败',
      error: error.message
    });
  }
});

// 删除策略
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const strategy = await Strategy.findByPk(id);

    if (!strategy) {
      return res.status(404).json({
        success: false,
        message: '策略不存在'
      });
    }

    // 检查权限
    if (strategy.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: '无权删除该策略'
      });
    }

    await strategy.destroy();

    res.json({
      success: true,
      message: '策略删除成功'
    });
  } catch (error) {
    console.error('删除策略错误:', error);
    res.status(500).json({
      success: false,
      message: '删除策略失败',
      error: error.message
    });
  }
});

module.exports = router;


// 策略监控相关API
const strategyMonitor = require('../services/strategyMonitor');

// 启动策略监控
router.post('/monitor/start', authMiddleware, async (req, res) => {
  try {
    const { strategyId, symbol, quantity } = req.body;
    const userId = req.user.id;

    if (!strategyId || !symbol || !quantity) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    // 获取策略信息
    const strategy = await Strategy.findByPk(strategyId);
    if (!strategy) {
      return res.status(404).json({
        success: false,
        message: '策略不存在'
      });
    }

    // 启动监控
    const monitorKey = strategyMonitor.startMonitoring({
      strategyId: strategy.id,
      strategyCode: strategy.code,
      strategyLanguage: strategy.language || 'javascript',
      strategyParams: strategy.parameters || {},
      symbol,
      quantity,
      userId,
      onSignal: async (signalData) => {
        // 信号回调：自动下单
        console.log('📊 收到策略信号，自动下单:', signalData);
        
        try {
          // 这里可以调用交易API自动下单
          // 目前先通过事件通知前端
          const orderData = {
            symbol: signalData.symbol,
            side: signalData.signal.type === 'buy' || signalData.signal.type === 'open_long' ? 'buy' : 'sell',
            orderType: 'strategy',
            price: signalData.signal.price,
            quantity: signalData.quantity,
            strategyId: signalData.strategyId,
            strategyName: strategy.name,
            reason: signalData.signal.reason
          };

          // 触发自动下单事件（前端会监听）
          global.io && global.io.to(`user_${userId}`).emit('strategy-signal', orderData);
          
        } catch (error) {
          console.error('自动下单失败:', error);
        }
      }
    });

    res.json({
      success: true,
      data: {
        monitorKey,
        strategyId: strategy.id,
        strategyName: strategy.name,
        symbol,
        quantity
      },
      message: '策略监控已启动'
    });

  } catch (error) {
    console.error('启动策略监控失败:', error);
    res.status(500).json({
      success: false,
      message: '启动失败: ' + error.message
    });
  }
});

// 停止策略监控
router.post('/monitor/stop', authMiddleware, async (req, res) => {
  try {
    const { monitorKey } = req.body;

    if (!monitorKey) {
      return res.status(400).json({
        success: false,
        message: '缺少监控键'
      });
    }

    strategyMonitor.stopMonitoring(monitorKey);

    res.json({
      success: true,
      message: '策略监控已停止'
    });

  } catch (error) {
    console.error('停止策略监控失败:', error);
    res.status(500).json({
      success: false,
      message: '停止失败: ' + error.message
    });
  }
});

// 获取用户的活跃监控
router.get('/monitor/active', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const monitors = strategyMonitor.getUserMonitors(userId);

    res.json({
      success: true,
      data: { monitors }
    });

  } catch (error) {
    console.error('获取活跃监控失败:', error);
    res.status(500).json({
      success: false,
      message: '获取失败: ' + error.message
    });
  }
});

// 更新市场数据（供数据服务调用）
router.post('/monitor/update-market-data', async (req, res) => {
  try {
    const { symbol, data } = req.body;

    if (!symbol || !data) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    strategyMonitor.updateMarketData(symbol, data);

    res.json({
      success: true,
      message: '市场数据已更新'
    });

  } catch (error) {
    console.error('更新市场数据失败:', error);
    res.status(500).json({
      success: false,
      message: '更新失败: ' + error.message
    });
  }
});

module.exports = router;
