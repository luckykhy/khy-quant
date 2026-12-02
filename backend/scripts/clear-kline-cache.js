/**
 * 清除K线缓存
 * 用法: node clear-kline-cache.js [symbol]
 * 示例: node clear-kline-cache.js sh000300
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { KlineCache } = require('../src/models');

async function clearCache(symbol = null) {
  console.log('='.repeat(60));
  console.log('清除 K线缓存');
  console.log('='.repeat(60));
  console.log();

  try {
    let where = {};
    
    if (symbol) {
      where.symbol = symbol;
      console.log(`清除标的: ${symbol}`);
    } else {
      console.log('清除所有标的');
    }
    
    const count = await KlineCache.destroy({
      where,
      truncate: !symbol // 只有清除所有时才使用truncate
    });

    console.log(`✅ 已清除 ${count} 条缓存记录`);
    console.log();
    console.log('下次请求K线数据时将从数据源重新获取');
    console.log();

  } catch (error) {
    console.error('❌ 清除缓存失败:', error.message);
  }

  process.exit(0);
}

// 从命令行参数获取标的代码
const symbol = process.argv[2];
clearCache(symbol);
