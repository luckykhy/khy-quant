# -*- coding: utf-8 -*-
"""
AKShare 数据获取脚本 - 简化版本
参考 akshare-usage-example.py 的成功实现
"""
import os
import sys

# 添加AKShare源码路径
akshare_path = os.path.join(os.path.dirname(__file__), '..', '..', '数据源', 'akshare-main')
if os.path.exists(akshare_path):
    sys.path.insert(0, akshare_path)
    print(f"✅ 使用AKShare源码: {akshare_path}", file=sys.stderr)

import json
import pandas as pd
from datetime import datetime

# SSL 修复
import ssl
import urllib3
urllib3.disable_warnings()
ssl._create_default_https_context = ssl._create_unverified_context

# 导入 AKShare
import akshare as ak

def get_stock_kline(symbol, period='daily', start_date=None, end_date=None, instrument_type='stock'):
    """获取K线数据 - 简化版本，参考成功的示例"""
    try:
        print(f"📊 获取K线: symbol={symbol}, type={instrument_type}, period={period}", file=sys.stderr)
        print(f"   日期: {start_date} 至 {end_date}", file=sys.stderr)
        
        # 根据类型选择接口
        if instrument_type == 'index':
            # 指数：使用 stock_zh_index_daily（和示例相同）
            print(f"   使用指数接口: stock_zh_index_daily", file=sys.stderr)
            
            # 转换符号格式
            # 检查是否已经有前缀
            if symbol.startswith('sh') or symbol.startswith('sz'):
                # 已经有前缀，直接使用
                ak_symbol = symbol
                print(f"   符号已有前缀: {symbol}", file=sys.stderr)
            elif symbol.startswith('399'):
                # 深圳指数
                ak_symbol = f"sz{symbol}"
                print(f"   转换符号: {symbol} -> {ak_symbol}", file=sys.stderr)
            else:
                # 上海指数
                ak_symbol = f"sh{symbol}"
                print(f"   转换符号: {symbol} -> {ak_symbol}", file=sys.stderr)
            
            df = ak.stock_zh_index_daily(symbol=ak_symbol)
            
        else:
            # 股票：根据周期选择接口
            if period in ('1m', '1min', '5m', '5min', '15m', '15min', '30m', '30min', '60m', '60min', '1h'):
                # 分钟线：使用 stock_zh_a_hist_min_em
                period_map = {
                    '1m': '1', '1min': '1',
                    '5m': '5', '5min': '5',
                    '15m': '15', '15min': '15',
                    '30m': '30', '30min': '30',
                    '60m': '60', '60min': '60', '1h': '60',
                }
                ak_period = period_map.get(period, '1')
                print(f"   使用分钟线接口: stock_zh_a_hist_min_em, period={ak_period}", file=sys.stderr)
                df = ak.stock_zh_a_hist_min_em(symbol=symbol, period=ak_period, adjust='qfq',
                                               start_date=start_date or '1990-01-01 09:30:00',
                                               end_date=end_date or datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
            else:
                # 日线
                print(f"   使用股票接口: stock_zh_a_hist", file=sys.stderr)
                df = ak.stock_zh_a_hist(symbol=symbol, period=period if period not in ('daily','1d','day') else 'daily', adjust="qfq")
        
        if df.empty:
            return {"success": False, "error": "无数据"}
        
        print(f"   原始数据: {len(df)} 条", file=sys.stderr)
        print(f"   列名: {list(df.columns)}", file=sys.stderr)
        
        # 统一列名
        df.columns = df.columns.str.lower()
        
        # 确保有日期列（日线用'date'/'日期'，分钟线用'时间'/'time'）
        date_col_candidates = ['date', '日期', '时间', 'time', 'datetime']
        found_date_col = None
        for col in date_col_candidates:
            if col in df.columns:
                found_date_col = col
                break
        
        if found_date_col is None:
            if df.index.name and ('date' in str(df.index.name).lower() or '时间' in str(df.index.name) or '日期' in str(df.index.name)):
                df['date'] = df.index
                found_date_col = 'date'
            else:
                return {"success": False, "error": f"找不到日期列: {list(df.columns)}"}
        
        # 统一使用 'date' 列名
        if found_date_col != 'date':
            df.rename(columns={found_date_col: 'date'}, inplace=True)
        
        # 确保日期是 datetime 类型
        df['date'] = pd.to_datetime(df['date'])
        
        # 日期过滤
        if start_date:
            start_dt = pd.to_datetime(start_date)
            df = df[df['date'] >= start_dt]
            print(f"   开始日期过滤: {start_date}, 剩余 {len(df)} 条", file=sys.stderr)
        
        if end_date:
            end_dt = pd.to_datetime(end_date)
            df = df[df['date'] <= end_dt]
            print(f"   结束日期过滤: {end_date}, 剩余 {len(df)} 条", file=sys.stderr)
        
        print(f"   最终数据: {len(df)} 条", file=sys.stderr)
        
        # 统一列名（中英文兼容）
        column_map = {
            '开盘': 'open',
            '最高': 'high', 
            '最低': 'low',
            '收盘': 'close',
            '成交量': 'volume',
            # 分钟线列名
            '时间': 'date',
            '开盘价': 'open',
            '最高价': 'high',
            '最低价': 'low',
            '收盘价': 'close',
        }
        df.rename(columns=column_map, inplace=True)
        
        # 转换为K线格式
        kline_data = []
        for _, row in df.iterrows():
            # 分钟线时间格式：YYYY-MM-DD HH:MM:SS 或 YYYY-MM-DD HH:MM
            time_val = row['date']
            if hasattr(time_val, 'strftime'):
                time_str = time_val.strftime('%Y-%m-%d %H:%M') if hasattr(time_val, 'hour') and time_val.hour > 0 else time_val.strftime('%Y-%m-%d')
            else:
                time_str = str(time_val)[:16]  # 截取到分钟
            
            kline_data.append({
                "time": time_str,
                "open": float(row['open']),
                "high": float(row['high']),
                "low": float(row['low']),
                "close": float(row['close']),
                "volume": int(row['volume']) if 'volume' in row and pd.notna(row['volume']) else 0
            })
        
        return {
            "success": True,
            "symbol": symbol,
            "kline": kline_data,
            "count": len(kline_data),
            "source": "AKShare"
        }
        
    except Exception as e:
        print(f"❌ 错误: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc(file=sys.stderr)
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"error": "参数不足"}))
        sys.exit(1)
    
    action = sys.argv[1]
    symbol = sys.argv[2]
    
    if action == "kline":
        # 参数: kline symbol period startDate endDate instrumentType
        period = sys.argv[3] if len(sys.argv) > 3 else 'daily'
        start_date = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] else None
        end_date = sys.argv[5] if len(sys.argv) > 5 and sys.argv[5] else None
        instrument_type = sys.argv[6] if len(sys.argv) > 6 else 'stock'
        
        # 转换日期格式 YYYYMMDD -> YYYY-MM-DD
        if start_date and len(start_date) == 8:
            start_date = f"{start_date[:4]}-{start_date[4:6]}-{start_date[6:8]}"
        if end_date and len(end_date) == 8:
            end_date = f"{end_date[:4]}-{end_date[4:6]}-{end_date[6:8]}"
        
        result = get_stock_kline(symbol, period, start_date, end_date, instrument_type)
    else:
        result = {"error": "仅支持 kline 操作"}
    
    print(json.dumps(result, ensure_ascii=False, default=str))
