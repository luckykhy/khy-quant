# -*- coding: utf-8 -*-
"""
修复AKShare代理问题
禁用系统代理,直接连接
"""

import os
import sys

# 禁用所有代理环境变量
os.environ['HTTP_PROXY'] = ''
os.environ['HTTPS_PROXY'] = ''
os.environ['http_proxy'] = ''
os.environ['https_proxy'] = ''
os.environ['NO_PROXY'] = '*'
os.environ['no_proxy'] = '*'

print("✅ 已禁用所有代理设置")
print("环境变量:")
print(f"HTTP_PROXY: {os.environ.get('HTTP_PROXY', '(未设置)')}")
print(f"HTTPS_PROXY: {os.environ.get('HTTPS_PROXY', '(未设置)')}")

# 测试AKShare连接
try:
    import akshare as ak
    print("\n🔄 测试AKShare连接...")
    
    # 测试获取指数数据
    df = ak.stock_zh_index_spot_em()
    print(f"✅ 成功获取 {len(df)} 条指数数据")
    print(f"示例: {df.head(3)[['代码', '名称', '最新价']].to_dict('records')}")
    
except Exception as e:
    print(f"❌ 测试失败: {e}")
    sys.exit(1)

print("\n✅ 代理问题已修复!")
