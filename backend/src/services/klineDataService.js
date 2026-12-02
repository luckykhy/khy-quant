const KlineData = require('../models/KlineData');
const { Op } = require('sequelize');
const moment = require('moment');

class KlineDataService {
  /**
   * 保存K线数据到数据库
   */
  async saveKlineData(symbol, name, period, klineArray) {
    try {
      if (!klineArray || klineArray.length === 0) {
        return { success: false, count: 0 };
      }
      
      console.log(`💾 保存 ${symbol} 的 ${period} K线数据, 共 ${klineArray.length} 条`);
      
      // 🔥 修复字段映射: time -> trade_date
      const records = klineArray.map(item => ({
        symbol: symbol,
        name: name,
        period: period,
        trade_date: item.time || item.date || item.trade_date, // 支持多种格式
        open_price: item.open,
        high_price: item.high,
        low_price: item.low,
        close_price: item.close,
        volume: item.volume,
        amount: item.amount || 0,
        change_amount: item.change || 0,
        change_percent: item.changePercent || item.change_percent || 0,
        turnover_rate: item.turnoverRate || item.turnover_rate || 0
      }));
      
      // 🔥 分批插入,避免SQL过长
      const batchSize = 500; // 每批500条
      let totalInserted = 0;
      
      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);
        console.log(`  插入第 ${i + 1}-${Math.min(i + batchSize, records.length)} 条...`);
        
        const result = await KlineData.bulkCreate(batch, {
          updateOnDuplicate: [
            'name', 'open_price', 'high_price', 'low_price', 'close_price',
            'volume', 'amount', 'change_amount', 'change_percent', 'turnover_rate',
            'updated_at'
          ]
        });
        
        totalInserted += result.length;
      }
      
      console.log(`✅ 保存成功: ${totalInserted} 条记录`);
      return { success: true, count: totalInserted };
    } catch (error) {
      console.error('保存K线数据失败:', error);
      return { success: false, count: 0, error: error.message };
    }
  }
  
  /**
   * 查询K线数据
   */
  async getKlineData(symbol, period, startDate, endDate, limit = 1000) {
    try {
      const where = {
        symbol: symbol,
        period: period
      };
      
      if (startDate || endDate) {
        where.trade_date = {};
        if (startDate) {
          where.trade_date[Op.gte] = startDate;
        }
        if (endDate) {
          where.trade_date[Op.lte] = endDate;
        }
      }
      
      const data = await KlineData.findAll({
        where: where,
        order: [['trade_date', 'ASC']], // 回测需要按时间升序
        limit: limit
      });
      
      return data.map(item => ({
        date: item.trade_date,
        open: parseFloat(item.open_price),
        high: parseFloat(item.high_price),
        low: parseFloat(item.low_price),
        close: parseFloat(item.close_price),
        volume: parseInt(item.volume),
        amount: parseFloat(item.amount),
        change: parseFloat(item.change_amount),
        changePercent: parseFloat(item.change_percent),
        turnoverRate: parseFloat(item.turnover_rate)
      }));
    } catch (error) {
      console.error('查询K线数据失败:', error);
      return [];
    }
  }
  
  /**
   * 获取最新的交易日期
   */
  async getLatestDate(symbol, period) {
    try {
      const latest = await KlineData.findOne({
        where: { symbol, period },
        order: [['trade_date', 'DESC']],
        attributes: ['trade_date']
      });
      
      return latest ? latest.trade_date : null;
    } catch (error) {
      console.error('获取最新日期失败:', error);
      return null;
    }
  }
  
  /**
   * 检查数据是否需要更新
   */
  async needsUpdate(symbol, period) {
    const latestDate = await this.getLatestDate(symbol, period);
    
    if (!latestDate) {
      return true; // 没有数据,需要更新
    }
    
    const today = moment().format('YYYY-MM-DD');
    const latest = moment(latestDate).format('YYYY-MM-DD');
    
    // 如果最新数据不是今天,需要更新
    return latest !== today;
  }
  
  /**
   * 获取数据统计信息
   */
  async getDataStats(symbol, period) {
    try {
      const { sequelize } = require('../config/database');
      const stats = await KlineData.findOne({
        where: { symbol, period },
        attributes: [
          [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
          [sequelize.fn('MIN', sequelize.col('trade_date')), 'earliest_date'],
          [sequelize.fn('MAX', sequelize.col('trade_date')), 'latest_date']
        ],
        raw: true
      });
      
      return stats;
    } catch (error) {
      console.error('获取统计信息失败:', error);
      return null;
    }
  }
}

module.exports = new KlineDataService();
