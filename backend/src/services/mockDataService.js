/**
 * 模拟数据服务
 * 为策略系统提供基本的模拟K线数据
 */

class MockDataService {
  /**
   * 生成模拟K线数据
   */
  generateMockKLineData(symbol, count = 100) {
    const data = [];
    const basePrice = symbol.includes('300') ? 4200 : 12.45;
    let currentPrice = basePrice;
    const startTime = new Date();
    startTime.setDate(startTime.getDate() - count);

    for (let i = 0; i < count; i++) {
      const timestamp = new Date(startTime);
      timestamp.setDate(timestamp.getDate() + i);

      // 生成价格波动
      const change = (Math.random() - 0.5) * (currentPrice * 0.05);
      const open = currentPrice;
      const close = currentPrice + change;
      const high = Math.max(open, close) + Math.random() * (currentPrice * 0.02);
      const low = Math.min(open, close) - Math.random() * (currentPrice * 0.02);
      const volume = Math.floor(Math.random() * 1000000) + 100000;

      data.push({
        timestamp: timestamp.toISOString(),
        time: timestamp.toISOString().split('T')[0], // 添加time字段（YYYY-MM-DD格式）
        date: timestamp.toISOString().split('T')[0], // 添加date字段
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        volume: volume
      });

      currentPrice = close;
    }

    return data;
  }

  /**
   * 计算移动平均线
   */
  calculateMA(data, period) {
    if (!data || data.length < period) return [];
    
    const ma = [];
    for (let i = period - 1; i < data.length; i++) {
      let sum = 0;
      for (let j = 0; j < period; j++) {
        sum += data[i - j].close;
      }
      ma.push({
        timestamp: data[i].timestamp,
        value: parseFloat((sum / period).toFixed(2))
      });
    }
    return ma;
  }

  /**
   * 获取K线数据（模拟接口，兼容原有调用）
   */
  async getKLineData(symbol, startDate, endDate, limit = 100) {
    // 直接返回模拟数据
    return this.generateMockKLineData(symbol, limit);
  }

  /**
   * 保存K线数据（空实现，兼容原有调用）
   */
  async saveKLineData(data) {
    // 不实际保存，只是为了兼容原有接口
    console.log(`模拟保存 ${data.length} 条K线数据`);
    return true;
  }
}

module.exports = new MockDataService();