# -*- coding: utf-8 -*-
"""
直接测试AKShare的stock_zh_index_daily函数
"""

import sys
import os

# 添加 AKShare 路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

# 应用 SSL 修复
import ssl
import urllib3
urllib3.disable_warnings()
ssl._create_default_https_context = ssl._create_unverified_context

import akshare as ak
import pandas as pd

print("=" * 60)
print("测试 AKShare stock_zh_index_daily 函数")
print("=" * 60)

try:
    print("\n测试1: 获取沪深300指数数据 (symbol='sh000300')")
    print("-" * 60)
    df = ak.stock_zh_index_daily(symbol="sh000300")
    
    print(f"✅ 成功获取数据")
    print(f"   数据量: {len(df)} 条")
    print(f"   列名: {list(df.columns)}")
    print(f"\n前5行数据:")
    print(df.head())
    print(f"\n后5行数据:")
    print(df.tail())
    
except Exception as e:
    print(f"❌ 失败: {e}")
    import traceback
    traceback.print_exc()

print("\n" + "=" * 60)
