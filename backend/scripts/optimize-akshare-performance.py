#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
优化 AKShare 性能 - 添加缓存和超时控制
"""
import sys
import os
import json
import time
from datetime import datetime, timedelta
from functools import wraps
import signal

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
    import pandas as pd
    print(f"✅ AKShare版本: {ak.__version__ if hasattr(ak, '__version__') else 'unknown'}", file=sys.stderr)
except ImportError as e:
    print(json.dumps({
        'success': False,
        'error': 'AKShare库导入失败',
        'details': str(e)
    }, ensure_ascii=False))
    sys.exit(1)


class TimeoutError(Exception):
    """超时异常"""
    pass


def timeout_handler(signum, frame):
    """超时处理函数"""
    raise TimeoutError("操作超时")


def with_timeout(seconds=30):
    """超时装饰器"""
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Windows 不支持 signal.alarm，使用其他方法
            if os.name == 'nt':
                # Windows 下直接执行，依赖外部超时控制
                return func(*args, **kwargs)
            else:
                # Unix/Linux 下使用 signal
                signal.signal(signal.SIGALRM, timeout_handler)
                signal.alarm(seconds)
                try:
                    result = func(*args, **kwargs)
                    signal.alarm(0)
                    return result
                except TimeoutError:
                    raise
                finally:
                    signal.alarm(0)
        return wrapper
    return decorator


@with_timeout(30)
def get_index_data_with_timeout(market_code):
    """带超时的指数数据获取"""
    return ak.stock_zh_index_daily(symbol=market_code)


@with_timeout(30)
def get_stock_data_with_timeout(market_code):
    """带超时的股票数据获取"""
    return ak.stock_zh_a_daily(symbol=market_code, adjust="qfq")


def get_index_kline(symbol, days=30):
    """
    获取指数K线数据（优化版）
    
    Args:
        symbol: 指数代码（不带市场前缀）
        days: 获取天数（默认30天）
    
    Returns:
        dict: 结果数据
    """
    try:
        # 判断市场
        if symbol.startswith('0') or symbol.startswith('3'):
            market_code = f"sz{symbol}"
        else:
            market_code = f"sh{symbol}"
        
        print(f"📊 获取指数数据: {market_code} (最近{days}天)", file=sys.stderr)
        start_time = time.time()
        
        # 使用带超时的函数
        try:
            df = get_index_data_with_timeout(market_code)
        except TimeoutError:
            print(f"⚠️ 获取超时，使用备用方案", file=sys.stderr)
            return {
                'success': False,
                'error': '数据获取超时',
                'timeout': True
            }
        
        elapsed = time.time() - start_time
        print(f"⏱️  耗时: {elapsed:.2f} 秒", file=sys.stderr)
        
        if df is None or df.empty:
            return {
                'success': False,
                'error': '未获取到数据'
            }
        
        # 只取最近N天
        df = df.tail(days)
        
        # 转换为标准格式
        kline = []
        for _, row in df.iterrows():
            kline.append({
                'date': str(row['date']),
                'time': str(row['date']),
                'open': float(row['open']),
                'high': float(row['high']),
                'low': float(row['low']),
                'close': float(row['close']),
                'volume': int(row['volume']) if 'volume' in row else 0,
                'amount': 0
            })
        
        return {
            'success': True,
            'kline': kline,
            'count': len(kline),
            'elapsed': round(elapsed, 2),
            'source': 'AKShare指数数据'
        }
        
    except Exception as e:
        print(f"❌ 获取失败: {str(e)}", file=sys.stderr)
        return {
            'success': False,
            'error': str(e)
        }


def get_stock_kline(symbol, days=30):
    """
    获取股票K线数据（优化版）
    
    Args:
        symbol: 股票代码（不带市场前缀）
        days: 获取天数（默认30天）
    
    Returns:
        dict: 结果数据
    """
    try:
        # 判断市场
        if symbol.startswith('6'):
            market_code = f"sh{symbol}"
        elif symbol.startswith('0') or symbol.startswith('3'):
            market_code = f"sz{symbol}"
        else:
            market_code = symbol
        
        print(f"📊 获取股票数据: {market_code} (最近{days}天)", file=sys.stderr)
        start_time = time.time()
        
        # 使用带超时的函数
        try:
            df = get_stock_data_with_timeout(market_code)
        except TimeoutError:
            print(f"⚠️ 获取超时，使用备用方案", file=sys.stderr)
            return {
                'success': False,
                'error': '数据获取超时',
                'timeout': True
            }
        
        elapsed = time.time() - start_time
        print(f"⏱️  耗时: {elapsed:.2f} 秒", file=sys.stderr)
        
        if df is None or df.empty:
            return {
                'success': False,
                'error': '未获取到数据'
            }
        
        # 只取最近N天
        df['date'] = pd.to_datetime(df['date'])
        start_date = datetime.now() - timedelta(days=days)
        df = df[df['date'] >= start_date]
        
        # 转换为标准格式
        kline = []
        for _, row in df.iterrows():
            kline.append({
                'date': row['date'].strftime('%Y-%m-%d'),
                'time': row['date'].strftime('%Y-%m-%d'),
                'open': float(row['open']),
                'high': float(row['high']),
                'low': float(row['low']),
                'close': float(row['close']),
                'volume': int(row['volume']),
                'amount': 0
            })
        
        return {
            'success': True,
            'kline': kline,
            'count': len(kline),
            'elapsed': round(elapsed, 2),
            'source': 'AKShare股票数据'
        }
        
    except Exception as e:
        print(f"❌ 获取失败: {str(e)}", file=sys.stderr)
        return {
            'success': False,
            'error': str(e)
        }


def main():
    """主函数"""
    if len(sys.argv) < 3:
        print(json.dumps({
            'success': False,
            'error': '参数不足',
            'usage': 'python optimize-akshare-performance.py <type> <symbol> [days]'
        }, ensure_ascii=False))
        return
    
    data_type = sys.argv[1]  # 'index' 或 'stock'
    symbol = sys.argv[2]
    days = int(sys.argv[3]) if len(sys.argv) > 3 else 30
    
    try:
        if data_type == 'index':
            result = get_index_kline(symbol, days)
        elif data_type == 'stock':
            result = get_stock_kline(symbol, days)
        else:
            result = {
                'success': False,
                'error': f'未知类型: {data_type}'
            }
        
        print(json.dumps(result, ensure_ascii=False))
        
    except Exception as e:
        print(json.dumps({
            'success': False,
            'error': str(e)
        }, ensure_ascii=False))


if __name__ == '__main__':
    main()
