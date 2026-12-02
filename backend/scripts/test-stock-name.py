# -*- coding: utf-8 -*-
"""
测试股票名称获取
"""
import os
os.environ['HTTP_PROXY'] = ''
os.environ['HTTPS_PROXY'] = ''
os.environ['http_proxy'] = ''
os.environ['https_proxy'] = ''

import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

import ssl
import urllib3
urllib3.disable_warnings()
ssl._create_default_https_context = ssl._create_unverified_context

import akshare as ak

symbol = "600519"

print(f"测试获取股票 {symbol} 的名称")
print("=" * 60)

try:
    info_df = ak.stock_individual_info_em(symbol=symbol)
    print("获取到的信息：")
    print(info_df)
    print()
    
    if not info_df.empty:
        name_row = info_df[info_df['item'] == '股票简称']
        if not name_row.empty:
            stock_name = name_row.iloc[0]['value']
            print(f"✅ 股票名称: {stock_name}")
        else:
            print("❌ 未找到'股票简称'字段")
    else:
        print("❌ 返回空数据")
except Exception as e:
    print(f"❌ 错误: {e}")
