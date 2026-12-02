/**
 * 调试持仓计算问题
 */
const { Sequelize } = require('sequelize');
const { Trade } = require('../src/models');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

async function debugPositions() {
  try {
    console.log('🔍 调试持仓计算...\n');

    // 查询所有买入记录
    const buyTrades = await Trade.findAll({
      where: { 
        side: 'buy',
        status: 'filled'
      },
      order: [['createdAt', 'DESC']],
      limit: 10,
      raw: true
    });

    console.log(`📊 最近10条买入记录:`);
    buyTrades.forEach((trade, index) => {
      console.log(`  ${index + 1}. ID:${trade.id} | ${trade.symbol} | 数量:${trade.quantity} | 价格:${trade.price} | isClosed:${trade.isClosed} | 用户:${trade.user_id}`);
    });
    console.log('');

    // 查询所有卖出记录
    const sellTrades = await Trade.findAll({
      where: { 
        side: 'sell',
        status: 'filled'
      },
      order: [['createdAt', 'DESC']],
      limit: 10,
      raw: true
    });

    console.log(`📊 最近10条卖出记录:`);
    if (sellTrades.length === 0) {
      console.log('  （无卖出记录）');
    } else {
      sellTrades.forEach((trade, index) => {
        console.log(`  ${index + 1}. ID:${trade.id} | ${trade.symbol} | 数量:${trade.quantity} | 价格:${trade.price} | 用户:${trade.user_id}`);
      });
    }
    console.log('');

    // 按用户分组统计
    const [userStats] = await Trade.sequelize.query(`
      SELECT 
        user_id,
        COUNT(*) as total_trades,
        SUM(CASE WHEN side = 'buy' THEN 1 ELSE 0 END) as buy_count,
        SUM(CASE WHEN side = 'sell' THEN 1 ELSE 0 END) as sell_count,
        SUM(CASE WHEN side = 'buy' AND is_closed = false THEN 1 ELSE 0 END) as open_positions
      FROM trades
      WHERE status = 'filled'
      GROUP BY user_id
    `);

    console.log('📊 用户交易统计:');
    userStats.forEach((stat, index) => {
      console.log(`  用户${stat.user_id}: 总交易${stat.total_trades}笔 | 买入${stat.buy_count}笔 | 卖出${stat.sell_count}笔 | 未平仓${stat.open_positions}笔`);
    });
    console.log('');

    // 检查is_closed字段
    const [closedStats] = await Trade.sequelize.query(`
      SELECT 
        is_closed,
        COUNT(*) as count
      FROM trades
      WHERE side = 'buy' AND status = 'filled'
      GROUP BY is_closed
    `);

    console.log('📊 买入记录的is_closed统计:');
    closedStats.forEach(stat => {
      console.log(`  is_closed=${stat.is_closed}: ${stat.count}笔`);
    });
    console.log('');

    // 模拟持仓计算（针对第一个用户）
    if (buyTrades.length > 0) {
      const userId = buyTrades[0].user_id;
      console.log(`🧮 模拟计算用户${userId}的持仓:\n`);

      const userBuyTrades = await Trade.findAll({
        where: { 
          user_id: userId,
          side: 'buy',
          status: 'filled',
          isClosed: false
        },
        raw: true
      });

      console.log(`  未平仓的买入记录: ${userBuyTrades.length}笔`);
      
      const positions = {};
      userBuyTrades.forEach(trade => {
        if (!positions[trade.symbol]) {
          positions[trade.symbol] = {
            symbol: trade.symbol,
            totalQuantity: 0,
            totalCost: 0
          };
        }
        positions[trade.symbol].totalQuantity += parseFloat(trade.quantity);
        positions[trade.symbol].totalCost += parseFloat(trade.amount);
      });

      console.log(`  计算出的持仓:`);
      Object.values(positions).forEach((pos, index) => {
        console.log(`    ${index + 1}. ${pos.symbol} | 数量:${pos.totalQuantity} | 成本:${pos.totalCost.toFixed(2)}`);
      });
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ 调试失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

debugPositions();
