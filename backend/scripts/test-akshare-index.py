# -*- coding: utf-8 -*-
import sys
import os

# 添加AKShare源码路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

# 禁用SSL验证
import ssl
import urllib3
urllib3.disable_warnings()
ssl._create_default_https_context = ssl._create_unverified_context

import akshare as ak

print("测试AKShare指数数据获取")
print("=" * 60)

try:
    print("\n1. 测试 stock_zh_index_daily (上证指数)")
    df = ak.stock_zh_index_daily(symbol="000001")
    print(f"   列名: {df.columns.tolist()}")
    print(f"   数据量: {len(df)} 条")
    print(f"\n   最近2天数据:")
    print(df.tail(2))
except Exception as e:
    print(f"   ❌ 失败: {e}")

try:
    print("\n2. 测试 stock_zh_index_daily_em (东方财富接口)")
    df = ak.stock_zh_index_daily_em(symbol="sh000001")
    print(f"   列名: {df.columns.tolist()}")
    print(f"   数据量: {len(df)} 条")
    print(f"\n   最近2天数据:")
    print(df.tail(2))
except Exception as e:
    print(f"   ❌ 失败: {e}")

try:
    print("\n3. 测试 index_zh_a_hist (通用指数历史)")
    df = ak.index_zh_a_hist(symbol="000001", period="daily")
    print(f"   列名: {df.columns.tolist()}")
    print(f"   数据量: {len(df)} 条")
    print(f"\n   最近2天数据:")
    print(df.tail(2))
except Exception as e:
    print(f"   ❌ 失败: {e}")

print("\n" + "=" * 60)
print("测试完成")
