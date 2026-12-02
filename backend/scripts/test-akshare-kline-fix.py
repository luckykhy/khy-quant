#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
测试 AKShare K线数据获取修复
"""
import sys
import os
import json

# 添加 AKShare 路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

# 禁用代理
os.environ['NO_PROXY'] = '*'
os.environ['no_proxy'] = '*'
for key in ['HTTP_PROXY', 'HTTPS_PROXY', 'http_proxy', 'https_proxy']:
    if key in os.environ:
        del os.environ[key]

import akshare as ak
from datetime import datetime, timedelta

print("="*60)
print("测试 AKShare K线数据获取")
print("="*60)

# 测试1: 指数数据
print("\n测试1: 上证指数 (000001) - 使用 stock_zh_index_daily")
print("-"*60)
try:
    df = ak.stock_zh_index_daily(symbol="sh000001")
    df_recent = df.tail(30)
    print(f"✅ 成功获取 {len(df_recent)} 条数据")
    print(f"\n最新5天:")
    print(df_recent[['date', 'open', 'high', 'low', 'close', 'volume']].tail())
    
    # 转换为 JSON 格式
    latest = df_recent.iloc[-1]
    result = {
        'success': True,
        'kline': [{
            'date': str(latest['date']),
            'open': float(latest['open']),
            'high': float(latest['high']),
            'low': float(latest['low']),
            'close': float(latest['close']),
            'volume': int(latest['volume']) if 'volume' in latest else 0
        }],
        'count': len(df_recent),
        'source': 'AKShare指数数据'
    }
    print(f"\nJSON格式:")
    print(json.dumps(result, ensure_ascii=False, indent=2))
except Exception as e:
    print(f"❌ 失败: {e}")

# 测试2: 沪深300指数
print("\n测试2: 沪深300 (000300) - 使用 stock_zh_index_daily")
print("-"*60)
try:
    df = ak.stock_zh_index_daily(symbol="sh000300")
    df_recent = df.tail(30)
    print(f"✅ 成功获取 {len(df_recent)} 条数据")
    print(f"\n最新5天:")
    print(df_recent[['date', 'open', 'high', 'low', 'close', 'volume']].tail())
except Exception as e:
    print(f"❌ 失败: {e}")

# 测试3: 股票数据
print("\n测试3: 贵州茅台 (600519) - 使用 stock_zh_a_daily")
print("-"*60)
try:
    df = ak.stock_zh_a_daily(symbol="sh600519", adjust="qfq")
    df_recent = df.tail(30)
    print(f"✅ 成功获取 {len(df_recent)} 条数据")
    print(f"\n最新5天:")
    print(df_recent[['date', 'open', 'high', 'low', 'close', 'volume']].tail())
except Exception as e:
    print(f"❌ 失败: {e}")

# 测试4: 深证成指
print("\n测试4: 深证成指 (399001) - 使用 stock_zh_index_daily")
print("-"*60)
try:
    df = ak.stock_zh_index_daily(symbol="sz399001")
    df_recent = df.tail(30)
    print(f"✅ 成功获取 {len(df_recent)} 条数据")
    print(f"\n最新5天:")
    print(df_recent[['date', 'open', 'high', 'low', 'close', 'volume']].tail())
except Exception as e:
    print(f"❌ 失败: {e}")

print("\n" + "="*60)
print("测试完成")
print("="*60)
print("\n关键发现:")
print("  - 指数使用: ak.stock_zh_index_daily(symbol='sh000001')")
print("  - 股票使用: ak.stock_zh_a_daily(symbol='sh600519', adjust='qfq')")
print("  - 必须添加市场前缀: sh/sz")
