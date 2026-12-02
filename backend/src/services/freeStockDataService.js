const axios = require('axios');
const akshareDataService = require('./akshareDataService');

class FreeStockDataService {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 60000; // 1分钟缓存
    this.akshareEnabled = true; // 是否启用AKShare
  }

  // 获取股票数据（优先使用AKShare，然后尝试其他免费数据源）
  async getStockData(symbol) {
    const cacheKey = `stock_${symbol}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      console.log(`使用缓存数据: ${symbol}`);
      return { ...cached.data, source: cached.data.source + '(缓存)' };
    }

    try {
      // 数据源优先级：AKShare > 新浪财经 > 腾讯财经 > 网易财经 > 模拟数据
      const dataSources = [];
      
      // 如果启用AKShare，优先使用
      if (this.akshareEnabled) {
        dataSources.push(() => this.fetchFromAKShare(symbol));
      }
      
      // 添加其他数据源作为备选
      dataSources.push(
        () => this.fetchFromSina(symbol),
        () => this.fetchFromTencent(symbol),
        () => this.fetchFromNetease(symbol)
      );

      for (const fetchData of dataSources) {
        try {
          const result = await fetchData();
          if (result && result.kline && result.kline.length > 0) {
            // 缓存数据
            this.cache.set(cacheKey, {
              data: result,
              timestamp: Date.now()
            });
            return result;
          }
        } catch (error) {
          console.warn(`数据源获取失败: ${error.message}`);
          continue;
        }
      }

      // 如果所有数据源都失败，返回模拟数据
      console.log('所有数据源都失败，返回模拟数据');
      return this.generateMockData(symbol);

    } catch (error) {
      console.error('获取股票数据失败:', error);
      return this.generateMockData(symbol);
    }
  }

  // 从AKShare获取数据
  async fetchFromAKShare(symbol) {
    try {
      console.log(`尝试从AKShare获取数据: ${symbol}`);
      const data = await akshareDataService.getStockData(symbol);
      
      return {
        kline: data.kline,
        currentPrice: data.currentPrice,
        volume: data.volume,
        amount: data.amount,
        change: data.change,
        changePercent: data.changePercent,
        source: 'AKShare'
      };
    } catch (error) {
      throw new Error(`AKShare获取失败: ${error.message}`);
    }
  }

  // 从新浪财经获取数据
  async fetchFromSina(symbol) {
    try {
      // 转换股票代码格式
      const sinaSymbol = this.convertToSinaFormat(symbol);
      
      // 新浪财经实时数据API
      const realtimeUrl = `https://hq.sinajs.cn/list=${sinaSymbol}`;
      const response = await axios.get(realtimeUrl, {
        timeout: 5000,
        headers: {
          'Referer': 'https://finance.sina.com.cn',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      if (response.data) {
        const data = this.parseSinaData(response.data, symbol);
        return {
          ...data,
          source: '新浪财经'
        };
      }

      throw new Error('新浪财经数据为空');
    } catch (error) {
      throw new Error(`新浪财经获取失败: ${error.message}`);
    }
  }

  // 从腾讯财经获取数据
  async fetchFromTencent(symbol) {
    try {
      const tencentSymbol = this.convertToTencentFormat(symbol);
      
      // 腾讯财经API
      const url = `https://qt.gtimg.cn/q=${tencentSymbol}`;
      const response = await axios.get(url, {
        timeout: 5000,
        headers: {
          'Referer': 'https://gu.qq.com',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      if (response.data) {
        const data = this.parseTencentData(response.data, symbol);
        return {
          ...data,
          source: '腾讯财经'
        };
      }

      throw new Error('腾讯财经数据为空');
    } catch (error) {
      throw new Error(`腾讯财经获取失败: ${error.message}`);
    }
  }

  // 从网易财经获取数据
  async fetchFromNetease(symbol) {
    try {
      const neteaseSymbol = this.convertToNeteaseFormat(symbol);
      
      // 网易财经API
      const url = `https://api.money.126.net/data/feed/${neteaseSymbol}`;
      const response = await axios.get(url, {
        timeout: 5000,
        headers: {
          'Referer': 'https://money.163.com',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      if (response.data) {
        const data = this.parseNeteaseData(response.data, symbol);
        return {
          ...data,
          source: '网易财经'
        };
      }

      throw new Error('网易财经数据为空');
    } catch (error) {
      throw new Error(`网易财经获取失败: ${error.message}`);
    }
  }

  // 转换股票代码格式
  convertToSinaFormat(symbol) {
    if (symbol.startsWith('sh')) {
      return 'sh' + symbol.substring(2);
    } else if (symbol.startsWith('sz')) {
      return 'sz' + symbol.substring(2);
    } else if (symbol.length === 6) {
      // 根据代码判断市场
      if (symbol.startsWith('6')) {
        return 'sh' + symbol;
      } else {
        return 'sz' + symbol;
      }
    }
    return symbol;
  }

  convertToTencentFormat(symbol) {
    if (symbol.startsWith('sh')) {
      return 'sh' + symbol.substring(2);
    } else if (symbol.startsWith('sz')) {
      return 'sz' + symbol.substring(2);
    } else if (symbol.length === 6) {
      if (symbol.startsWith('6')) {
        return 'sh' + symbol;
      } else {
        return 'sz' + symbol;
      }
    }
    return symbol;
  }

  convertToNeteaseFormat(symbol) {
    if (symbol.startsWith('sh')) {
      return '0' + symbol.substring(2);
    } else if (symbol.startsWith('sz')) {
      return '1' + symbol.substring(2);
    } else if (symbol.length === 6) {
      if (symbol.startsWith('6')) {
        return '0' + symbol;
      } else {
        return '1' + symbol;
      }
    }
    return symbol;
  }

  // 解析新浪财经数据
  parseSinaData(data, symbol) {
    try {
      const lines = data.split('\n').filter(line => line.trim());
      if (lines.length === 0) throw new Error('数据格式错误');

      const line = lines[0];
      const match = line.match(/="([^"]+)"/);
      if (!match) throw new Error('数据解析失败');

      const fields = match[1].split(',');
      if (fields.length < 32) throw new Error('数据字段不足');

      const currentPrice = parseFloat(fields[3]);
      const open = parseFloat(fields[1]);
      const high = parseFloat(fields[4]);
      const low = parseFloat(fields[5]);
      const volume = parseInt(fields[8]);

      // 生成历史K线数据（模拟）
      const kline = this.generateHistoricalData(currentPrice, open, high, low, volume);

      return {
        kline,
        currentPrice,
        volume,
        change: currentPrice - parseFloat(fields[2])
      };
    } catch (error) {
      throw new Error(`新浪数据解析失败: ${error.message}`);
    }
  }

  // 解析腾讯财经数据
  parseTencentData(data, symbol) {
    try {
      const lines = data.split('\n').filter(line => line.trim());
      if (lines.length === 0) throw new Error('数据格式错误');

      const line = lines[0];
      const match = line.match(/="([^"]+)"/);
      if (!match) throw new Error('数据解析失败');

      const fields = match[1].split('~');
      if (fields.length < 50) throw new Error('数据字段不足');

      const currentPrice = parseFloat(fields[3]);
      const open = parseFloat(fields[5]);
      const high = parseFloat(fields[33]);
      const low = parseFloat(fields[34]);
      const volume = parseInt(fields[6]);

      const kline = this.generateHistoricalData(currentPrice, open, high, low, volume);

      return {
        kline,
        currentPrice,
        volume,
        change: parseFloat(fields[31])
      };
    } catch (error) {
      throw new Error(`腾讯数据解析失败: ${error.message}`);
    }
  }

  // 解析网易财经数据
  parseNeteaseData(data, symbol) {
    try {
      if (typeof data === 'string') {
        data = JSON.parse(data);
      }

      const stockData = Object.values(data)[0];
      if (!stockData) throw new Error('股票数据不存在');

      const currentPrice = parseFloat(stockData.price);
      const open = parseFloat(stockData.open);
      const high = parseFloat(stockData.high);
      const low = parseFloat(stockData.low);
      const volume = parseInt(stockData.volume);

      const kline = this.generateHistoricalData(currentPrice, open, high, low, volume);

      return {
        kline,
        currentPrice,
        volume,
        change: parseFloat(stockData.updown)
      };
    } catch (error) {
      throw new Error(`网易数据解析失败: ${error.message}`);
    }
  }

  // 生成历史K线数据（基于当前价格模拟）
  generateHistoricalData(currentPrice, open, high, low, volume) {
    const kline = [];
    let price = currentPrice * 0.95; // 从较低价格开始

    for (let i = 0; i < 60; i++) {
      const date = new Date();
      date.setDate(date.getDate() - (60 - i));

      const change = (Math.random() - 0.5) * (currentPrice * 0.02);
      const dayOpen = price;
      const dayClose = i === 59 ? currentPrice : dayOpen + change;
      const dayHigh = Math.max(dayOpen, dayClose) + Math.random() * (currentPrice * 0.01);
      const dayLow = Math.min(dayOpen, dayClose) - Math.random() * (currentPrice * 0.01);
      const dayVolume = Math.floor(volume * (0.5 + Math.random()));

      kline.push({
        time: date.toISOString().split('T')[0],
        open: parseFloat(dayOpen.toFixed(2)),
        high: parseFloat(dayHigh.toFixed(2)),
        low: parseFloat(dayLow.toFixed(2)),
        close: parseFloat(dayClose.toFixed(2)),
        volume: dayVolume
      });

      price = dayClose;
    }

    return kline;
  }

  // 生成模拟数据
  generateMockData(symbol) {
    const basePrice = this.getBasePrice(symbol);
    const kline = [];
    let currentPrice = basePrice;

    for (let i = 0; i < 60; i++) {
      const date = new Date();
      date.setDate(date.getDate() - (60 - i));

      const change = (Math.random() - 0.5) * (basePrice * 0.03);
      const open = currentPrice;
      const close = open + change;
      const high = Math.max(open, close) + Math.random() * (basePrice * 0.015);
      const low = Math.min(open, close) - Math.random() * (basePrice * 0.015);
      const volume = Math.floor(Math.random() * 2000000) + 500000;

      kline.push({
        time: date.toISOString().split('T')[0],
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        volume: volume
      });

      currentPrice = close;
    }

    return {
      kline,
      indicators: {
        ma20: this.calculateMA(kline, 20),
        ma60: this.calculateMA(kline, 60)
      },
      currentPrice,
      volume: kline[kline.length - 1].volume,
      change: currentPrice - basePrice,
      source: '模拟数据'
    };
  }

  // 计算移动平均线
  calculateMA(data, period) {
    const ma = [];
    for (let i = 0; i < data.length; i++) {
      if (i < period - 1) {
        ma.push(null);
      } else {
        let sum = 0;
        for (let j = 0; j < period; j++) {
          sum += data[i - j].close;
        }
        ma.push(sum / period);
      }
    }
    return ma;
  }

  // 获取基础价格
  getBasePrice(symbol) {
    const priceMap = {
      'sh000300': 4200,
      'sh000001': 3200,
      'sz399001': 11000,
      'sz399006': 2300,
      '000001': 13.5,
      '000002': 18.2,
      '600036': 42.8,
      '600519': 1680
    };
    return priceMap[symbol] || 15.0;
  }

  // 清理过期缓存
  clearExpiredCache() {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp > this.cacheTimeout) {
        this.cache.delete(key);
      }
    }
  }

  // 检查AKShare环境
  async checkAKShareEnvironment() {
    try {
      return await akshareDataService.checkEnvironment();
    } catch (error) {
      return {
        available: false,
        message: `AKShare环境检查失败: ${error.message}`
      };
    }
  }

  // 安装AKShare依赖
  async installAKShareDependencies() {
    try {
      return await akshareDataService.installDependencies();
    } catch (error) {
      throw new Error(`AKShare依赖安装失败: ${error.message}`);
    }
  }

  // 启用/禁用AKShare
  setAKShareEnabled(enabled) {
    this.akshareEnabled = enabled;
    console.log(`AKShare数据源已${enabled ? '启用' : '禁用'}`);
  }

  // 获取数据源状态
  getDataSourceStatus() {
    return {
      akshare: {
        enabled: this.akshareEnabled,
        name: 'AKShare',
        description: 'Python金融数据接口库，提供真实股票数据'
      },
      sina: {
        enabled: true,
        name: '新浪财经',
        description: '新浪财经免费API接口'
      },
      tencent: {
        enabled: true,
        name: '腾讯财经',
        description: '腾讯财经免费API接口'
      },
      netease: {
        enabled: true,
        name: '网易财经',
        description: '网易财经免费API接口'
      },
      mock: {
        enabled: true,
        name: '模拟数据',
        description: '本地生成的模拟股票数据'
      }
    };
  }
}

module.exports = new FreeStockDataService();