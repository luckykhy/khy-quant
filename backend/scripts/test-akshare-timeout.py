#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
测试 AKShare 超时问题
"""
import sys
import os
import time
from datetime import datetime, timedelta

# 禁用代理
os.environ['NO_PROXY'] = '*'
os.environ['no_proxy'] = '*'
for key in ['HTTP_PROXY', 'HTTPS_PROXY', 'http_proxy', 'https_proxy']:
    if key in os.environ:
        del os.environ[key]

# 添加 akshare 源码路径
akshare_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '../数据源/akshare-main'))
sys.path.insert(0, akshare_path)

try:
    import akshare as ak
    print(f"✅ AKShare版本: {ak.__version__ if hasattr(ak, '__version__') else 'unknown'}")
    print(f"✅ AKShare路径: {akshare_path}")
except ImportError as e:
    print(f"❌ AKShare导入失败: {e}")
    sys.exit(1)

def test_index_data(symbol, market_prefix):
    """测试指数数据获取"""
    market_code = f"{market_prefix}{symbol}"
    print(f"\n{'='*60}")
    print(f"📊 测试指数: {market_code}")
    print(f"{'='*60}")
    
    try:
        start_time = time.time()
        print(f"⏱️  开始时间: {datetime.now().strftime('%H:%M:%S')}")
        
        # 获取指数每日数据
        df = ak.stock_zh_index_daily(symbol=market_code)
        
        elapsed = time.time() - start_time
        print(f"⏱️  耗时: {elapsed:.2f} 秒")
        
        if df is not None and not df.empty:
            print(f"✅ 成功获取 {len(df)} 条数据")
            print(f"📅 日期范围: {df['date'].min()} 到 {df['date'].max()}")
            
            # 显示最新数据
            latest = df.iloc[-1]
            print(f"\n最新数据 ({latest['date']}):")
            print(f"  开盘: {latest['open']}")
            print(f"  最高: {latest['high']}")
            print(f"  最低: {latest['low']}")
            print(f"  收盘: {latest['close']}")
            print(f"  成交量: {latest['volume']}")
            
            return True
        else:
            print(f"❌ 未获取到数据")
            return False
            
    except Exception as e:
        elapsed = time.time() - start_time
        print(f"❌ 获取失败 (耗时 {elapsed:.2f} 秒)")
        print(f"错误: {str(e)}")
        return False

def test_stock_data(symbol, market_prefix):
    """测试股票数据获取"""
    market_code = f"{market_prefix}{symbol}"
    print(f"\n{'='*60}")
    print(f"📊 测试股票: {market_code}")
    print(f"{'='*60}")
    
    try:
        start_time = time.time()
        print(f"⏱️  开始时间: {datetime.now().strftime('%H:%M:%S')}")
        
        # 获取股票每日数据（最近30天）
        df = ak.stock_zh_a_daily(symbol=market_code, adjust="qfq")
        
        elapsed = time.time() - start_time
        print(f"⏱️  耗时: {elapsed:.2f} 秒")
        
        if df is not None and not df.empty:
            # 只取最近30天
            df['date'] = pd.to_datetime(df['date'])
            start_date = datetime.now() - timedelta(days=30)
            df = df[df['date'] >= start_date]
            
            print(f"✅ 成功获取 {len(df)} 条数据（最近30天）")
            print(f"📅 日期范围: {df['date'].min()} 到 {df['date'].max()}")
            
            # 显示最新数据
            latest = df.iloc[-1]
            print(f"\n最新数据 ({latest['date'].strftime('%Y-%m-%d')}):")
            print(f"  开盘: {latest['open']}")
            print(f"  最高: {latest['high']}")
            print(f"  最低: {latest['low']}")
            print(f"  收盘: {latest['close']}")
            print(f"  成交量: {latest['volume']}")
            
            return True
        else:
            print(f"❌ 未获取到数据")
            return False
            
    except Exception as e:
        elapsed = time.time() - start_time
        print(f"❌ 获取失败 (耗时 {elapsed:.2f} 秒)")
        print(f"错误: {str(e)}")
        return False

if __name__ == '__main__':
    import pandas as pd
    
    print("="*60)
    print("AKShare 超时问题诊断")
    print("="*60)
    
    # 测试指数
    indices = [
        ('000001', 'sh', '上证指数'),
        ('000300', 'sh', '沪深300'),
        ('399001', 'sz', '深证成指'),
        ('399006', 'sz', '创业板指')
    ]
    
    print("\n" + "="*60)
    print("测试指数数据获取")
    print("="*60)
    
    for symbol, market, name in indices:
        print(f"\n测试 {name} ({symbol})")
        test_index_data(symbol, market)
        time.sleep(1)  # 避免请求过快
    
    # 测试股票
    stocks = [
        ('600519', 'sh', '贵州茅台'),
        ('000858', 'sz', '五粮液'),
        ('600036', 'sh', '招商银行')
    ]
    
    print("\n" + "="*60)
    print("测试股票数据获取")
    print("="*60)
    
    for symbol, market, name in stocks:
        print(f"\n测试 {name} ({symbol})")
        test_stock_data(symbol, market)
        time.sleep(1)  # 避免请求过快
    
    print("\n" + "="*60)
    print("测试完成")
    print("="*60)
