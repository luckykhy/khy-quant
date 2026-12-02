# -*- coding: utf-8 -*-
"""
测试修复后的 akshare_data.py
"""
import subprocess
import json
import sys

print("=" * 60)
print("📊 测试修复后的 AKShare 数据脚本")
print("=" * 60)

# 测试1: 获取股票实时数据
print("\n测试1: 获取股票实时数据 (600519 贵州茅台)")
print("-" * 60)
try:
    result = subprocess.run(
        [sys.executable, "akshare_scripts/akshare_data.py", "realtime", "600519"],
        capture_output=True,
        text=True,
        encoding='utf-8'
    )
    if result.returncode == 0:
        data = json.loads(result.stdout)
        if "error" in data:
            print(f"❌ 错误: {data['error']}")
        else:
            print(f"✅ 成功!")
            print(f"   股票代码: {data['symbol']}")
            print(f"   股票名称: {data['name']}")
            print(f"   最新价格: {data['current_price']}")
            print(f"   涨跌幅: {data['change_percent']}%")
            print(f"   数据源: {data['source']}")
    else:
        print(f"❌ 执行失败: {result.stderr}")
except Exception as e:
    print(f"❌ 异常: {e}")

# 测试2: 获取指数实时数据
print("\n测试2: 获取指数实时数据 (sh000001 上证指数)")
print("-" * 60)
try:
    result = subprocess.run(
        [sys.executable, "akshare_scripts/akshare_data.py", "index", "sh000001"],
        capture_output=True,
        text=True,
        encoding='utf-8'
    )
    if result.returncode == 0:
        data = json.loads(result.stdout)
        if "error" in data:
            print(f"❌ 错误: {data['error']}")
        else:
            print(f"✅ 成功!")
            print(f"   指数代码: {data['symbol']}")
            print(f"   最新价格: {data['current_price']}")
            print(f"   数据源: {data['source']}")
    else:
        print(f"❌ 执行失败: {result.stderr}")
except Exception as e:
    print(f"❌ 异常: {e}")

# 测试3: 获取K线数据
print("\n测试3: 获取K线数据 (600519 最近10天)")
print("-" * 60)
try:
    result = subprocess.run(
        [sys.executable, "akshare_scripts/akshare_data.py", "kline", "600519", "10"],
        capture_output=True,
        text=True,
        encoding='utf-8'
    )
    if result.returncode == 0:
        data = json.loads(result.stdout)
        if "error" in data:
            print(f"❌ 错误: {data['error']}")
        else:
            print(f"✅ 成功! 获取到 {len(data['kline'])} 条K线数据")
            print(f"   最新一天: {data['kline'][-1]['time']}")
            print(f"   收盘价: {data['kline'][-1]['close']}")
            print(f"   数据源: {data['source']}")
    else:
        print(f"❌ 执行失败: {result.stderr}")
except Exception as e:
    print(f"❌ 异常: {e}")

print("\n" + "=" * 60)
print("测试完成")
print("=" * 60)
