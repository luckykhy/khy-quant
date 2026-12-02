# -*- coding: utf-8 -*-
"""
测试 akshareService.py 的数据获取
"""
import os
os.environ['HTTP_PROXY'] = ''
os.environ['HTTPS_PROXY'] = ''
os.environ['http_proxy'] = ''
os.environ['https_proxy'] = ''

import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

import akshare as ak

# 测试指数数据
print("测试指数数据获取...")
print("=" * 60)

symbol = "sh000001"
print(f"获取 {symbol} 数据...")

try:
    df = ak.stock_zh_index_daily(symbol=symbol)
    print(f"✅ 成功获取 {len(df)} 条数据")
    print(f"\n列名: {list(df.columns)}")
    print(f"\n最新一条数据:")
    print(df.iloc[-1])
    print(f"\n数据类型:")
    print(df.dtypes)
except Exception as e:
    print(f"❌ 失败: {e}")

# 测试股票数据
print("\n" + "=" * 60)
print("测试股票数据获取...")
print("=" * 60)

symbol = "sh600519"
print(f"获取 {symbol} 数据...")

try:
    df = ak.stock_zh_a_daily(symbol=symbol, adjust="qfq")
    print(f"✅ 成功获取 {len(df)} 条数据")
    print(f"\n列名: {list(df.columns)}")
    print(f"\n最新一条数据:")
    print(df.iloc[-1])
    print(f"\n数据类型:")
    print(df.dtypes)
except Exception as e:
    print(f"❌ 失败: {e}")
