# -*- coding: utf-8 -*-
"""
测试 AKShare SSL 问题并提供解决方案
"""
import sys
import os

# 添加本地 AKShare 路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

print("=" * 60)
print("🔧 AKShare SSL 问题诊断和修复")
print("=" * 60)

# 1. 检查 AKShare 版本
try:
    import akshare as ak
    print(f"\n✅ AKShare 版本: {ak.__version__}")
except Exception as e:
    print(f"\n❌ 导入 AKShare 失败: {e}")
    sys.exit(1)

# 2. 尝试禁用 SSL 验证
print("\n📝 方案1: 禁用 SSL 证书验证")
print("-" * 60)

import ssl
import urllib3

# 禁用 SSL 警告
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# 创建不验证证书的 SSL 上下文
ssl._create_default_https_context = ssl._create_unverified_context

print("✅ 已禁用 SSL 证书验证")

# 3. 测试数据获取
print("\n🧪 测试数据获取...")
print("-" * 60)

try:
    print("\n1. 测试获取A股列表...")
    df = ak.stock_zh_a_spot_em()
    print(f"✅ 成功获取 {len(df)} 条A股数据")
    print(f"   示例: {df.head(3)[['代码', '名称']].to_dict('records')}")
except Exception as e:
    print(f"❌ 获取A股列表失败: {str(e)[:200]}")

try:
    print("\n2. 测试获取指数列表...")
    df = ak.stock_zh_index_spot_em()
    print(f"✅ 成功获取 {len(df)} 条指数数据")
    print(f"   示例: {df.head(3)[['代码', '名称']].to_dict('records')}")
except Exception as e:
    print(f"❌ 获取指数列表失败: {str(e)[:200]}")

try:
    print("\n3. 测试获取沪深300成分股...")
    df = ak.index_stock_cons_csindex(symbol="000300")
    print(f"✅ 成功获取 {len(df)} 条沪深300成分股数据")
except Exception as e:
    print(f"❌ 获取沪深300成分股失败: {str(e)[:200]}")

print("\n" + "=" * 60)
print("✅ AKShare SSL 修复测试完成")
print("=" * 60)

print("\n💡 使用建议:")
print("   1. 如果测试成功,可以在实际代码中添加 SSL 禁用代码")
print("   2. 在生产环境中,建议安装正确的 SSL 证书")
print("   3. 或者使用代理服务器来处理 SSL 验证")
