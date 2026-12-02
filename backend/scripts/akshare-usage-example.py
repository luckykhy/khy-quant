# -*- coding: utf-8 -*-
"""
AKShare 使用示例
展示如何使用修复后的 AKShare 获取数据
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

# 导入 AKShare
import akshare as ak
import pandas as pd

print("=" * 60)
print("📊 AKShare 使用示例")
print("=" * 60)

# 示例1: 获取沪深300成分股
print("\n示例1: 获取沪深300成分股")
print("-" * 60)
try:
    df = ak.index_stock_cons_csindex(symbol="000300")
    print(f"✅ 成功获取 {len(df)} 条数据")
    print(f"\n前5条数据:")
    print(df[['成分券代码', '成分券名称', '交易所']].head())
    
    # 保存到 CSV
    output_file = 'hs300_constituents.csv'
    df.to_csv(output_file, index=False, encoding='utf-8-sig')
    print(f"\n✅ 数据已保存到: {output_file}")
except Exception as e:
    print(f"❌ 失败: {e}")

# 示例2: 获取上证50成分股
print("\n示例2: 获取上证50成分股")
print("-" * 60)
try:
    df = ak.index_stock_cons_csindex(symbol="000016")
    print(f"✅ 成功获取 {len(df)} 条数据")
    print(f"\n前5条数据:")
    print(df[['成分券代码', '成分券名称']].head())
except Exception as e:
    print(f"❌ 失败: {e}")

# 示例3: 获取中证500成分股
print("\n示例3: 获取中证500成分股")
print("-" * 60)
try:
    df = ak.index_stock_cons_csindex(symbol="000905")
    print(f"✅ 成功获取 {len(df)} 条数据")
    print(f"\n前5条数据:")
    print(df[['成分券代码', '成分券名称']].head())
except Exception as e:
    print(f"❌ 失败: {e}")

# 示例4: 获取上证指数历史数据
print("\n示例4: 获取上证指数历史数据 (最近30天)")
print("-" * 60)
try:
    df = ak.stock_zh_index_daily(symbol="sh000001")
    df_recent = df.tail(30)
    print(f"✅ 成功获取历史数据")
    print(f"\n最近5天数据:")
    print(df_recent[['date', 'open', 'high', 'low', 'close', 'volume']].tail())
    
    # 保存到 CSV
    output_file = 'sh000001_history.csv'
    df.to_csv(output_file, index=False, encoding='utf-8-sig')
    print(f"\n✅ 数据已保存到: {output_file}")
except Exception as e:
    print(f"❌ 失败: {e}")

# 示例5: 获取深证成指历史数据
print("\n示例5: 获取深证成指历史数据 (最近30天)")
print("-" * 60)
try:
    df = ak.stock_zh_index_daily(symbol="sz399001")
    df_recent = df.tail(30)
    print(f"✅ 成功获取历史数据")
    print(f"\n最近5天数据:")
    print(df_recent[['date', 'open', 'high', 'low', 'close', 'volume']].tail())
except Exception as e:
    print(f"❌ 失败: {e}")

print("\n" + "=" * 60)
print("✅ 示例运行完成")
print("=" * 60)

print("\n💡 提示:")
print("   - 可用的指数代码: 000300(沪深300), 000016(上证50), 000905(中证500)")
print("   - 可用的指数历史: sh000001(上证), sz399001(深证), sz399006(创业板)")
print("   - 数据已保存为 CSV 文件,可以导入到数据库")
