// 使用 AKShare 更新数据到数据库
// Node.js 版本
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const fs = require('fs').promises;
const path = require('path');
const { Sequelize, Op } = require('sequelize');

// 导入数据库配置和模型
const { sequelize } = require('../src/config/database');
const Instrument = require('../src/models/Instrument');
const KlineData = require('../src/models/KlineData');

console.log('='.repeat(70));
console.log('📊 AKShare 数据更新工具 (Node.js版本)');
console.log('='.repeat(70));
console.log(`开始时间: ${new Date().toLocaleString('zh-CN')}`);
console.log('='.repeat(70));

// Python 路径
const PYTHON_PATH = 'D:\\Users\\25789\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

// 临时文件目录
const TEMP_DIR = path.join(__dirname, 'temp');

// 确保临时目录存在
async function ensureTempDir() {
  try {
    await fs.mkdir(TEMP_DIR, { recursive: true });
  } catch (err) {
    // 目录已存在
  }
}

// 执行 Python 脚本获取数据
async function runPythonScript(scriptContent) {
  const tempFile = path.join(TEMP_DIR, `akshare_${Date.now()}.py`);
  
  try {
    // 写入临时文件 (UTF-8 编码)
    await fs.writeFile(tempFile, scriptContent, 'utf-8');
    
    // 执行 (设置环境变量确保 UTF-8 输出)
    const { stdout, stderr } = await execAsync(
      `"${PYTHON_PATH}" "${tempFile}"`,
      { 
        encoding: 'utf8',
        env: { 
          ...process.env, 
          PYTHONIOENCODING: 'utf-8',
          PYTHONUTF8: '1'
        }
      }
    );
    
    // 删除临时文件
    await fs.unlink(tempFile);
    
    return { stdout, stderr };
  } catch (error) {
    // 尝试删除临时文件
    try {
      await fs.unlink(tempFile);
    } catch {}
    
    throw error;
  }
}

// 更新指数成分股
async function updateIndexConstituents() {
  console.log('\n[1] 更新指数成分股');
  console.log('-'.repeat(70));
  
  const indices = [
    { code: '000300', name: '沪深300' },
    { code: '000016', name: '上证50' },
    { code: '000905', name: '中证500' },
    { code: '000852', name: '中证1000' },
  ];
  
  let totalUpdated = 0;
  
  for (const index of indices) {
    try {
      console.log(`\n  获取 ${index.name} (${index.code}) 成分股...`);
      
      // Python 脚本 - 使用英文字段名避免编码问题
      const pythonScript = `
# -*- coding: utf-8 -*-
import sys
import os
import io

# 设置标准输出为 UTF-8
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

import ssl
import urllib3
urllib3.disable_warnings()
ssl._create_default_https_context = ssl._create_unverified_context

import akshare as ak
import json

df = ak.index_stock_cons_csindex(symbol="${index.code}")
# 重命名列为英文,避免编码问题
df_renamed = df[['成分券代码', '成分券名称']].copy()
df_renamed.columns = ['code', 'name']
result = df_renamed.to_dict('records')
print(json.dumps(result, ensure_ascii=False))
`;
      
      const { stdout } = await runPythonScript(pythonScript);
      const stocks = JSON.parse(stdout.trim());
      
      console.log(`  ✅ 获取 ${stocks.length} 条数据`);
      
      // 更新到数据库
      let updated = 0;
      for (const stock of stocks) {
        const stockCode = stock.code;
        const stockName = stock.name;
        
        // 检查数据有效性
        if (!stockCode || !stockName || typeof stockCode !== 'string' || typeof stockName !== 'string') {
          console.log(`  ⚠️ 跳过无效数据: ${JSON.stringify(stock)}`);
          continue;
        }
        
        const market = stockCode.startsWith('0') || stockCode.startsWith('3') ? 'SZSE' : 'SSE';
        
        const [instrument, created] = await Instrument.findOrCreate({
          where: { symbol: stockCode },
          defaults: {
            name: stockName,
            type: 'stock',
            market: market,
            category: 'A股'
          }
        });
        
        if (!created) {
          await instrument.update({
            name: stockName,
            market: market,
            category: 'A股'
          });
        }
        
        updated++;
      }
      
      totalUpdated += updated;
      console.log(`  ✅ 更新 ${updated} 条记录到数据库`);
      
    } catch (error) {
      console.log(`  ❌ 失败: ${error.message.substring(0, 100)}`);
    }
  }
  
  console.log(`\n  📊 总计更新: ${totalUpdated} 条记录`);
  return totalUpdated > 0;
}

// 更新指数历史数据
async function updateIndexHistory() {
  console.log('\n[2] 更新指数历史数据');
  console.log('-'.repeat(70));
  
  const indices = [
    { akSymbol: 'sh000001', name: '上证指数', dbSymbol: '000001' },
    { akSymbol: 'sz399001', name: '深证成指', dbSymbol: '399001' },
    { akSymbol: 'sz399006', name: '创业板指', dbSymbol: '399006' },
    { akSymbol: 'sh000300', name: '沪深300', dbSymbol: '000300' },
  ];
  
  let totalUpdated = 0;
  
  // 获取最近30天的日期范围
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);
  
  for (const index of indices) {
    try {
      console.log(`\n  获取 ${index.name} (${index.akSymbol}) 历史数据...`);
      
      // Python 脚本
      const pythonScript = `
# -*- coding: utf-8 -*-
import sys
import os
import io

# 设置标准输出为 UTF-8
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

import ssl
import urllib3
urllib3.disable_warnings()
ssl._create_default_https_context = ssl._create_unverified_context

import akshare as ak
import json
import pandas as pd
from datetime import datetime, timedelta

df = ak.stock_zh_index_daily(symbol="${index.akSymbol}")
df['date'] = pd.to_datetime(df['date'])

# 只取最近30天
start_date = datetime.now() - timedelta(days=30)
df_recent = df[df['date'] >= start_date]

result = df_recent.to_dict('records')
# 转换日期为字符串
for item in result:
    item['date'] = item['date'].strftime('%Y-%m-%d')

print(json.dumps(result, ensure_ascii=False))
`;
      
      const { stdout } = await runPythonScript(pythonScript);
      const klines = JSON.parse(stdout.trim());
      
      console.log(`  ✅ 获取 ${klines.length} 条数据 (最近30天)`);
      
      // 更新到数据库
      let updated = 0;
      for (const kline of klines) {
        const [record, created] = await KlineData.findOrCreate({
          where: {
            symbol: index.dbSymbol,
            period: 'daily',
            trade_date: kline.date
          },
          defaults: {
            open_price: parseFloat(kline.open),
            high_price: parseFloat(kline.high),
            low_price: parseFloat(kline.low),
            close_price: parseFloat(kline.close),
            volume: parseFloat(kline.volume)
          }
        });
        
        if (!created) {
          await record.update({
            open_price: parseFloat(kline.open),
            high_price: parseFloat(kline.high),
            low_price: parseFloat(kline.low),
            close_price: parseFloat(kline.close),
            volume: parseFloat(kline.volume)
          });
        }
        
        updated++;
      }
      
      totalUpdated += updated;
      console.log(`  ✅ 更新 ${updated} 条K线数据到数据库`);
      
    } catch (error) {
      console.log(`  ❌ 失败: ${error.message.substring(0, 100)}`);
    }
  }
  
  console.log(`\n  📊 总计更新: ${totalUpdated} 条K线记录`);
  return totalUpdated > 0;
}

// 更新A股列表
async function updateStockList() {
  console.log('\n[3] 更新A股列表 (从指数成分股)');
  console.log('-'.repeat(70));
  
  // 统计更新前的数量
  const beforeCount = await Instrument.count({ where: { type: 'stock' } });
  console.log(`  更新前: ${beforeCount} 只股票`);
  
  // 从多个指数获取股票列表
  const allStocks = new Map();
  
  const indices = [
    { code: '000300', name: '沪深300' },
    { code: '000016', name: '上证50' },
    { code: '000905', name: '中证500' },
    { code: '000852', name: '中证1000' },
  ];
  
  for (const index of indices) {
    try {
      const pythonScript = `
# -*- coding: utf-8 -*-
import sys
import os
import io

# 设置标准输出为 UTF-8
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

import ssl
import urllib3
urllib3.disable_warnings()
ssl._create_default_https_context = ssl._create_unverified_context

import akshare as ak
import json

df = ak.index_stock_cons_csindex(symbol="${index.code}")
# 重命名列为英文,避免编码问题
df_renamed = df[['成分券代码', '成分券名称']].copy()
df_renamed.columns = ['code', 'name']
result = df_renamed.to_dict('records')
print(json.dumps(result, ensure_ascii=False))
`;
      
      const { stdout } = await runPythonScript(pythonScript);
      const stocks = JSON.parse(stdout.trim());
      
      for (const stock of stocks) {
        if (stock.code && stock.name && typeof stock.code === 'string' && typeof stock.name === 'string') {
          allStocks.set(stock.code, stock.name);
        }
      }
    } catch (error) {
      // 忽略错误,继续下一个指数
    }
  }
  
  console.log(`  从指数获取: ${allStocks.size} 只不重复股票`);
  
  // 更新到数据库
  let updated = 0;
  for (const [stockCode, stockName] of allStocks) {
    // 检查数据有效性
    if (!stockCode || !stockName) {
      continue;
    }
    
    const market = stockCode.startsWith('0') || stockCode.startsWith('3') ? 'SZSE' : 'SSE';
    
    const [instrument, created] = await Instrument.findOrCreate({
      where: { symbol: stockCode },
      defaults: {
        name: stockName,
        type: 'stock',
        market: market,
        category: 'A股'
      }
    });
    
    if (!created) {
      await instrument.update({
        name: stockName,
        market: market,
        category: 'A股'
      });
    }
    
    updated++;
  }
  
  // 统计更新后的数量
  const afterCount = await Instrument.count({ where: { type: 'stock' } });
  
  console.log(`  更新后: ${afterCount} 只股票 (新增 ${afterCount - beforeCount} 只)`);
  console.log(`  ✅ 处理 ${updated} 条记录`);
  
  return true;
}

// 主函数
async function main() {
  let successCount = 0;
  
  try {
    // 确保临时目录存在
    await ensureTempDir();
    
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('✅ 数据库连接成功');
    
    // 1. 更新指数成分股
    if (await updateIndexConstituents()) {
      successCount++;
    }
    
    // 2. 更新指数历史数据
    if (await updateIndexHistory()) {
      successCount++;
    }
    
    // 3. 更新A股列表
    if (await updateStockList()) {
      successCount++;
    }
    
    // 总结
    console.log('\n' + '='.repeat(70));
    console.log('📊 更新完成');
    console.log('='.repeat(70));
    console.log(`完成时间: ${new Date().toLocaleString('zh-CN')}`);
    console.log(`成功任务: ${successCount}/3`);
    
    if (successCount === 3) {
      console.log('✅ 所有数据更新成功!');
    } else if (successCount > 0) {
      console.log(`⚠️ 部分数据更新成功 (${successCount}/3)`);
    } else {
      console.log('❌ 数据更新失败');
    }
    
    console.log('='.repeat(70));
    
    return successCount > 0;
    
  } catch (error) {
    console.error('\n❌ 发生错误:', error.message);
    console.error(error.stack);
    return false;
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 运行
if (require.main === module) {
  main()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { main, updateIndexConstituents, updateIndexHistory, updateStockList };
