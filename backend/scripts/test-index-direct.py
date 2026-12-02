# -*- coding: utf-8 -*-
import os
os.environ['HTTP_PROXY'] = ''
os.environ['HTTPS_PROXY'] = ''

import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

import akshare as ak

code = "000001"
market_code = f"sh{code}"

print(f"获取 {market_code} 数据...")

try:
    df = ak.stock_zh_index_daily(symbol=market_code)
    print(f"✅ 成功，数据量: {len(df)}")
    
    row = df.iloc[-1]
    print(f"\n最新数据:")
    print(f"  类型: {type(row)}")
    print(f"  内容: {row}")
    
    print(f"\n尝试访问字段:")
    print(f"  row['date'] = {row['date']}")
    print(f"  row['close'] = {row['close']}")
    
except Exception as e:
    print(f"❌ 错误: {e}")
    import traceback
    traceback.print_exc()
