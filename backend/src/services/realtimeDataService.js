/**
 * 实时数据服务
 * 模拟实时行情数据推送
 */

class RealtimeDataService {
  constructor() {
    this.subscribers = new Map(); // symbol -> Set of clients
    this.intervals = new Map(); // symbol -> interval
    this.baseData = new Map(); // symbol -> base price data
  }

  /**
   * 订阅实时数据
   */
  subscribe(symbol, client) {
    if (!this.subscribers.has(symbol)) {
      this.subscribers.set(symbol, new Set());
      this.startPushData(symbol);
    }
    
    this.subscribers.get(symbol).add(client);
    console.log(`客户端订阅实时数据: ${symbol}, 当前订阅数: ${this.subscribers.get(symbol).size}`);
  }

  /**
   * 取消订阅
   */
  unsubscribe(symbol, client) {
    if (this.subscribers.has(symbol)) {
      this.subscribers.get(symbol).delete(client);
      
      // 如果没有订阅者了，停止推送
      if (this.subscribers.get(symbol).size === 0) {
        this.stopPushData(symbol);
        this.subscribers.delete(symbol);
      }
    }
  }

  /**
   * 开始推送数据
   */
  async startPushData(symbol) {
    // 获取基础数据
    await this.initBaseData(symbol);
    
    // 每3秒推送一次数据
    const interval = setInterval(() => {
      this.pushRealtimeData(symbol);
    }, 3000);
    
    this.intervals.set(symbol, interval);
    
    // 立即推送一次
    this.pushRealtimeData(symbol);
  }

  /**
   * 停止推送数据
   */
  stopPushData(symbol) {
    if (this.intervals.has(symbol)) {
      clearInterval(this.intervals.get(symbol));
      this.intervals.delete(symbol);
      console.log(`停止推送实时数据: ${symbol}`);
    }
  }

  /**
   * 初始化基础数据
   */
  async initBaseData(symbol) {
    try {
      // 使用默认的模拟数据
      const basePrice = symbol.includes('300') ? 4200 : 12.45;
      this.baseData.set(symbol, {
        open_price: basePrice,
        close_price: basePrice,
        high_price: basePrice * 1.02,
        low_price: basePrice * 0.98,
        volume: 10000000,
        amount: basePrice * 10000000
      });
    } catch (error) {
      console.error('初始化基础数据失败:', error);
      // 使用默认值
      this.baseData.set(symbol, {
        open_price: 100,
        close_price: 100,
        high_price: 105,
        low_price: 95,
        volume: 10000000,
        amount: 1000000000
      });
    }
  }

  /**
   * 推送实时数据
   */
  pushRealtimeData(symbol) {
    const clients = this.subscribers.get(symbol);
    if (!clients || clients.size === 0) return;

    const baseData = this.baseData.get(symbol);
    if (!baseData) return;

    // 生成模拟的实时数据
    const realtimeData = this.generateRealtimeData(baseData);
    
    // 更新基础数据
    this.baseData.set(symbol, {
      ...baseData,
      close_price: realtimeData.current,
      high_price: Math.max(baseData.high_price, realtimeData.current),
      low_price: Math.min(baseData.low_price, realtimeData.current)
    });

    // 推送给所有订阅者
    const message = JSON.stringify({
      type: 'realtime',
      symbol,
      data: realtimeData,
      timestamp: new Date().toISOString()
    });

    clients.forEach(client => {
      if (client.readyState === 1) { // WebSocket.OPEN
        client.send(message);
      }
    });
  }

  /**
   * 生成实时数据
   */
  generateRealtimeData(baseData) {
    // 基于上一个收盘价生成新价格
    const lastPrice = baseData.close_price;
    
    // 随机波动 ±0.5%
    const changePercent = (Math.random() - 0.5) * 0.01;
    const current = lastPrice * (1 + changePercent);
    
    // 计算涨跌
    const change = current - baseData.open_price;
    const changeRate = (change / baseData.open_price * 100);
    
    // 生成成交量（随机）
    const volume = Math.floor(Math.random() * 1000000) + 500000;
    const amount = volume * current;

    return {
      symbol: baseData.symbol,
      current: parseFloat(current.toFixed(2)),
      open: baseData.open_price,
      high: Math.max(baseData.high_price, current),
      low: Math.min(baseData.low_price, current),
      preClose: baseData.open_price,
      change: parseFloat(change.toFixed(2)),
      changeRate: parseFloat(changeRate.toFixed(2)),
      volume: volume,
      amount: parseFloat(amount.toFixed(2)),
      time: new Date().toLocaleTimeString('zh-CN', { hour12: false })
    };
  }

  /**
   * 清理所有订阅
   */
  cleanup() {
    this.intervals.forEach((interval, symbol) => {
      clearInterval(interval);
    });
    this.intervals.clear();
    this.subscribers.clear();
    this.baseData.clear();
    console.log('实时数据服务已清理');
  }
}

module.exports = new RealtimeDataService();
