# -*- coding: utf-8 -*-
"""
测试股票数据获取 - 找出可用的API
"""
import os
# 禁用代理
os.environ['HTTP_PROXY'] = ''
os.environ['HTTPS_PROXY'] = ''
os.environ['http_proxy'] = ''
os.environ['https_proxy'] = ''
os.environ['NO_PROXY'] = '*'
os.environ['no_proxy'] = '*'

import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

import ssl
import urllib3
urllib3.disable_warnings()
ssl._create_default_https_context = ssl._create_unverified_context

import akshare as ak
import pandas as pd

print("=" * 60)
print("📊 测试不同的股票数据获取方法")
print("=" * 60)

test_symbol = "600519"  # 贵州茅台

# 方法1: stock_zh_a_hist (历史数据)
print("\n方法1: ak.stock_zh_a_hist() - 历史数据接口")
print("-" * 60)
try:
    df = ak.stock_zh_a_hist(symbol=test_symbol, period="daily", adjust="qfq")
    if not df.empty:
        latest = df.iloc[-1]
        print(f"✅ 成功! 最新数据:")
        print(f"   日期: {latest['日期']}")
        print(f"   收盘: {latest['收盘']}")
        print(f"   成交量: {latest['成交量']}")
    else:
        print("❌ 返回空数据")
except Exception as e:
    print(f"❌ 失败: {e}")

# 方法2: stock_zh_a_daily (每日数据)
print("\n方法2: ak.stock_zh_a_daily() - 每日数据接口")
print("-" * 60)
try:
    df = ak.stock_zh_a_daily(symbol=f"sh{test_symbol}", adjust="qfq")
    if not df.empty:
        latest = df.iloc[-1]
        print(f"✅ 成功! 最新数据:")
        print(f"   日期: {latest['date']}")
        print(f"   收盘: {latest['close']}")
    else:
        print("❌ 返回空数据")
except Exception as e:
    print(f"❌ 失败: {e}")

# 方法3: stock_individual_info_em (股票信息)
print("\n方法3: ak.stock_individual_info_em() - 股票基本信息")
print("-" * 60)
try:
    df = ak.stock_individual_info_em(symbol=test_symbol)
    print(f"✅ 成功! 获取到 {len(df)} 条信息")
    print(df)
except Exception as e:
    print(f"❌ 失败: {e}")

# 方法4: stock_zh_a_spot_em (实时行情 - 可能被限制)
print("\n方法4: ak.stock_zh_a_spot_em() - 实时行情接口")
print("-" * 60)
try:
    df = ak.stock_zh_a_spot_em()
    if not df.empty:
        stock_data = df[df['代码'] == test_symbol]
        if not stock_data.empty:
            print(f"✅ 成功! 找到股票数据")
            print(stock_data[['代码', '名称', '最新价', '涨跌幅']])
        else:
            print(f"⚠️ 获取成功但未找到股票 {test_symbol}")
    else:
        print("❌ 返回空数据")
except Exception as e:
    print(f"❌ 失败: {e}")

print("\n" + "=" * 60)
print("测试完成")
print("=" * 60)
