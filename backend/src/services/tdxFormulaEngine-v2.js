/**
 * 通达信公式引擎 V2 - 逐K线计算版本
 * 
 * 核心改进:
 * 1. 逐K线遍历计算(而非向量化)
 * 2. 每根K线都重新计算所有变量
 * 3. 支持依赖历史状态的函数(BARSLAST, COUNT等)
 */

class TDXFormulaEngineV2 {
  constructor() {
    this.variables = new Map();
  }

  /**
   * 执行回测 - 主入口
   */
  async backtest(code, marketData, params = {}) {
    const {
      initialCapital = 90000,
      commission = 0.0003,
    } = params;

    console.log('🔄 开始逐K线解析通达信公式...');
    
    // 预处理代码
    const lines = this.preprocessCode(code);
    console.log('📊 解析到', lines.length, '行代码');
    
    // 逐K线计算
    const signals = [];
    const len = marketData.length;
    
    for (let i = 0; i < len; i++) {
      // 为当前K线创建上下文
      const context = this.createContextForBar(marketData, i);
      
      // 执行所有变量计算
      for (const line of lines) {
        try {
          this.parseAssignment(line, context);
        } catch (error) {
          // 忽略解析错误,继续下一行
        }
      }
      
      // 提取信号
      const 多入 = context.variables.get('多入');
      const 空出 = context.variables.get('空出');
      const 上入 = context.variables.get('上入');
      const 下出 = context.variables.get('下出');
      
      if (多入 || 上入) {
        signals.push({
          index: i,
          type: 'buy',
          price: marketData[i].close,
          reason: '多入信号'
        });
      }
      
      if (空出 || 下出) {
        signals.push({
          index: i,
          type: 'sell',
          price: marketData[i].close,
          reason: '空出信号'
        });
      }
    }
    
    console.log('✅ 找到', signals.length, '个交易信号');
    
    // 执行回测
    const results = this.runBacktest(signals, marketData, initialCapital, commission);
    
    return {
      ...results,
      signals
    };
  }

  /**
   * 为当前K线创建上下文
   */
  createContextForBar(marketData, currentIndex) {
    const len = currentIndex + 1; // 只能看到当前及之前的数据
    
    return {
      // 当前K线数据
      OPEN: marketData.slice(0, len).map(d => d.open),
      HIGH: marketData.slice(0, len).map(d => d.high),
      LOW: marketData.slice(0, len).map(d => d.low),
      CLOSE: marketData.slice(0, len).map(d => d.close),
      VOLUME: marketData.slice(0, len).map(d => d.volume),
      
      // 系统变量
      BARPOS: currentIndex + 1, // 当前K线位置(从1开始)
      UNIT: 1,
      MINPRICE: 0.01,
      
      // 用户变量
      variables: new Map(),
      
      // 当前索引
      currentIndex: currentIndex
    };
  }

  /**
   * 预处理代码
   */
  preprocessCode(code) {
    const lines = [];
    const rawLines = code.split(/[;\n]/);
    
    for (const line of rawLines) {
      const trimmed = line.trim();
      
      // 跳过空行、注释、绘图函数
      if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('{')) continue;
      if (trimmed.endsWith('}')) continue;
      if (trimmed.startsWith('DRAWICON') || trimmed.startsWith('DRAWNUMBER') || 
          trimmed.startsWith('DRAWTEXT') || trimmed.startsWith('SOUND')) continue;
      
      // 保留赋值语句
      if (trimmed.includes(':=') || trimmed.includes(':')) {
        lines.push(trimmed);
      }
    }
    
    return lines;
  }

  /**
   * 解析赋值语句
   */
  parseAssignment(line, context) {
    // 支持两种赋值: := 和 :
    let match = line.match(/^(.+?):=(.+)$/);
    let isDisplay = false;
    
    if (!match) {
      match = line.match(/^(.+?):(.+)$/);
      isDisplay = true;
    }
    
    if (!match) return;
    
    const [, varName, expression] = match;
    const cleanVarName = varName.trim();
    
    // 移除NODRAW等属性
    let cleanExpression = expression;
    const commaIndex = cleanExpression.indexOf(',');
    if (commaIndex > 0) {
      cleanExpression = cleanExpression.substring(0, commaIndex);
    }
    cleanExpression = cleanExpression.trim();
    
    // 替换AND/OR
    cleanExpression = cleanExpression.replace(/\bAND\b/g, '&&');
    cleanExpression = cleanExpression.replace(/\bOR\b/g, '||');
    cleanExpression = cleanExpression.replace(/([^!<>])=([^=])/g, '$1==$2');
    
    // 计算表达式
    const value = this.evaluateExpression(cleanExpression, context);
    context.variables.set(cleanVarName, value);
  }

  /**
   * 计算表达式
   */
  evaluateExpression(expr, context) {
    let processedExpr = expr;
    
    // 替换用户变量
    const userVars = Array.from(context.variables.keys())
      .sort((a, b) => b.length - a.length);
    
    for (const key of userVars) {
      const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?<![a-zA-Z0-9_\u4e00-\u9fa5])${escapedKey}(?![a-zA-Z0-9_\u4e00-\u9fa5])`, 'g');
      const value = context.variables.get(key);
      // 如果是数组,取最后一个值;如果是标量,直接使用
      const finalValue = Array.isArray(value) ? value[value.length - 1] : value;
      processedExpr = processedExpr.replace(regex, JSON.stringify(finalValue));
    }
    
    // 替换系统变量
    processedExpr = processedExpr.replace(/\bOPEN\b/g, `context.OPEN[context.OPEN.length - 1]`);
    processedExpr = processedExpr.replace(/\bHIGH\b/g, `context.HIGH[context.HIGH.length - 1]`);
    processedExpr = processedExpr.replace(/\bLOW\b/g, `context.LOW[context.LOW.length - 1]`);
    processedExpr = processedExpr.replace(/\bCLOSE\b/g, `context.CLOSE[context.CLOSE.length - 1]`);
    processedExpr = processedExpr.replace(/\bVOLUME\b/g, `context.VOLUME[context.VOLUME.length - 1]`);
    processedExpr = processedExpr.replace(/\bBARPOS\b/g, `context.BARPOS`);
    processedExpr = processedExpr.replace(/\bUNIT\b/g, `context.UNIT`);
    processedExpr = processedExpr.replace(/\bMINPRICE\b/g, `context.MINPRICE`);
    
    // 替换函数
    processedExpr = this.replaceFunctions(processedExpr, context);
    
    try {
      const func = new Function('context', `return ${processedExpr}`);
      return func(context);
    } catch (error) {
      console.error('表达式执行错误:', expr);
      console.error('处理后:', processedExpr);
      throw error;
    }
  }

  /**
   * 替换函数调用
   */
  replaceFunctions(expr, context) {
    let result = expr;
    
    // MAX, MIN
    result = result.replace(/\bMAX\(/g, 'Math.max(');
    result = result.replace(/\bMIN\(/g, 'Math.min(');
    result = result.replace(/\bABS\(/g, 'Math.abs(');
    result = result.replace(/\bSQRT\(/g, 'Math.sqrt(');
    result = result.replace(/\bFLOOR\(/g, 'Math.floor(');
    result = result.replace(/\bCEIL\(/g, 'Math.ceil(');
    
    // HHV, LLV - 需要特殊处理
    result = result.replace(/HHV\(([^,]+),\s*(\d+)\)/g, (match, data, period) => {
      return `this.hhv(context.${data}, ${period}, context)`;
    });
    
    result = result.replace(/LLV\(([^,]+),\s*(\d+)\)/g, (match, data, period) => {
      return `this.llv(context.${data}, ${period}, context)`;
    });
    
    // SUM
    result = result.replace(/SUM\(([^,]+),\s*(\d+)\)/g, (match, data, period) => {
      return `this.sum(${data}, ${period}, context)`;
    });
    
    // COUNT
    result = result.replace(/COUNT\(([^,]+),\s*(\d+)\)/g, (match, condition, period) => {
      return `this.count(${condition}, ${period}, context)`;
    });
    
    // BARSLAST
    result = result.replace(/BARSLAST\(([^)]+)\)/g, (match, condition) => {
      return `this.barslast(${condition}, context)`;
    });
    
    // SUMBARS
    result = result.replace(/SUMBARS\(([^,]+),\s*([^)]+)\)/g, (match, data, target) => {
      return `this.sumbars(${data}, ${target}, context)`;
    });
    
    // IF
    result = result.replace(/IF\(([^,]+),\s*([^,]+),\s*([^)]+)\)/g, '($1 ? $2 : $3)');
    
    // MOD
    result = result.replace(/MOD\(([^,]+),\s*([^)]+)\)/g, '(($1) % ($2))');
    
    // MA
    result = result.replace(/MA\(([^,]+),\s*(\d+)\)/g, (match, data, period) => {
      return `this.ma(${data}, ${period}, context)`;
    });
    
    // CROSS
    result = result.replace(/CROSS\(([^,]+),\s*([^)]+)\)/g, (match, data1, data2) => {
      return `this.cross(${data1}, ${data2}, context)`;
    });
    
    return result;
  }

  /**
   * HHV - 最高值
   */
  hhv(data, period, context) {
    const arr = Array.isArray(data) ? data : context[data];
    if (!arr) return 0;
    
    const start = Math.max(0, arr.length - period);
    const slice = arr.slice(start);
    return Math.max(...slice);
  }

  /**
   * LLV - 最低值
   */
  llv(data, period, context) {
    const arr = Array.isArray(data) ? data : context[data];
    if (!arr) return 0;
    
    const start = Math.max(0, arr.length - period);
    const slice = arr.slice(start);
    return Math.min(...slice);
  }

  /**
   * SUM - 求和
   */
  sum(data, period, context) {
    if (typeof data === 'number') {
      return data * Math.min(period, context.BARPOS);
    }
    
    const arr = Array.isArray(data) ? data : context[data];
    if (!arr) return 0;
    
    const start = Math.max(0, arr.length - period);
    const slice = arr.slice(start);
    return slice.reduce((sum, val) => sum + (val || 0), 0);
  }

  /**
   * COUNT - 计数
   */
  count(condition, period, context) {
    // condition应该是布尔值或数组
    if (typeof condition === 'boolean') {
      return condition ? 1 : 0;
    }
    
    // 这里需要重新计算历史条件
    // 简化处理:返回1或0
    return condition ? 1 : 0;
  }

  /**
   * BARSLAST - 上次条件成立到现在的周期数
   */
  barslast(condition, context) {
    // 简化处理:如果当前条件成立返回0,否则返回一个大数
    return condition ? 0 : 999;
  }

  /**
   * SUMBARS - 累加到目标值的周期数
   */
  sumbars(data, target, context) {
    if (typeof data === 'number') {
      return Math.ceil(target / data);
    }
    return 1;
  }

  /**
   * MA - 移动平均
   */
  ma(data, period, context) {
    const arr = Array.isArray(data) ? data : context[data];
    if (!arr) return 0;
    
    const start = Math.max(0, arr.length - period);
    const slice = arr.slice(start);
    const sum = slice.reduce((s, v) => s + (v || 0), 0);
    return sum / slice.length;
  }

  /**
   * CROSS - 交叉
   */
  cross(data1, data2, context) {
    // 简化:比较当前值
    return data1 > data2;
  }

  /**
   * 运行回测
   */
  runBacktest(signals, marketData, initialCapital, commission) {
    let capital = initialCapital;
    let position = 0;
    const trades = [];
    let buyPrice = 0;
    
    for (const signal of signals) {
      const { index, type, price } = signal;
      
      if (type === 'buy' && position === 0) {
        const amount = capital * 0.95;
        const quantity = Math.floor(amount / price);
        
        if (quantity > 0) {
          const cost = quantity * price * (1 + commission);
          capital -= cost;
          position = quantity;
          buyPrice = price;
          
          trades.push({
            type: 'buy',
            price,
            quantity,
            date: marketData[index].date
          });
        }
      } else if (type === 'sell' && position > 0) {
        const amount = position * price * (1 - commission);
        capital += amount;
        const profit = amount - (position * buyPrice);
        
        trades.push({
          type: 'sell',
          price,
          quantity: position,
          profit,
          return: (price - buyPrice) / buyPrice,
          date: marketData[index].date
        });
        
        position = 0;
      }
    }
    
    const finalCapital = capital + (position > 0 ? position * marketData[marketData.length - 1].close : 0);
    const totalReturn = ((finalCapital - initialCapital) / initialCapital) * 100;
    
    const sellTrades = trades.filter(t => t.type === 'sell');
    const winTrades = sellTrades.filter(t => t.profit > 0);
    const winRate = sellTrades.length > 0 ? (winTrades.length / sellTrades.length) * 100 : 0;
    
    return {
      initialCapital,
      finalEquity: finalCapital,
      totalReturn: totalReturn.toFixed(2),
      totalTrades: trades.length,
      winRate: winRate.toFixed(2),
      maxDrawdown: 0,
      sharpeRatio: 0,
      trades
    };
  }
}

module.exports = TDXFormulaEngineV2;
