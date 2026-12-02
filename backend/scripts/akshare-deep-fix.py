# -*- coding: utf-8 -*-
"""
深度修复 AKShare SSL 问题
通过 monkey patch 修改底层 requests 和 urllib3
"""
import sys
import os

# 添加本地 AKShare 路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

print("=" * 60)
print("🔧 深度修复 AKShare SSL 问题")
print("=" * 60)

# 步骤1: 修改 urllib3
print("\n[1/5] 修改 urllib3...")
import urllib3
from urllib3.util import ssl_

# 保存原始函数
_original_create_urllib3_context = ssl_.create_urllib3_context

def _patched_create_urllib3_context(*args, **kwargs):
    """修补后的 SSL 上下文创建函数"""
    import ssl
    context = _original_create_urllib3_context(*args, **kwargs)
    context.check_hostname = False
    context.verify_mode = ssl.CERT_NONE
    return context

# 替换函数
ssl_.create_urllib3_context = _patched_create_urllib3_context
urllib3.util.ssl_.create_urllib3_context = _patched_create_urllib3_context

# 禁用警告
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
print("✅ urllib3 已修补")

# 步骤2: 修改 ssl 模块
print("\n[2/5] 修改 ssl 模块...")
import ssl
ssl._create_default_https_context = ssl._create_unverified_context
os.environ['PYTHONHTTPSVERIFY'] = '0'
print("✅ ssl 模块已修补")

# 步骤3: 修改 requests
print("\n[3/5] 修改 requests...")
import requests
from requests.adapters import HTTPAdapter
from requests.packages.urllib3.util.ssl_ import create_urllib3_context

class NoSSLVerifyAdapter(HTTPAdapter):
    """不验证 SSL 的适配器"""
    def init_poolmanager(self, *args, **kwargs):
        context = create_urllib3_context()
        context.check_hostname = False
        context.verify_mode = ssl.CERT_NONE
        kwargs['ssl_context'] = context
        return super().init_poolmanager(*args, **kwargs)
    
    def cert_verify(self, conn, url, verify, cert):
        """跳过证书验证"""
        conn.cert_reqs = 'CERT_NONE'
        conn.ca_certs = None
        conn.ca_cert_dir = None
        conn.ca_cert_data = None

# 创建全局 session
_global_session = requests.Session()
_global_session.mount('https://', NoSSLVerifyAdapter())
_global_session.mount('http://', NoSSLVerifyAdapter())
_global_session.verify = False

# 保存原始函数
_original_request = requests.request
_original_get = requests.get
_original_post = requests.post

def _patched_request(method, url, **kwargs):
    """修补后的 request 函数"""
    kwargs['verify'] = False
    return _original_request(method, url, **kwargs)

def _patched_get(url, **kwargs):
    """修补后的 get 函数"""
    kwargs['verify'] = False
    return _global_session.get(url, **kwargs)

def _patched_post(url, **kwargs):
    """修补后的 post 函数"""
    kwargs['verify'] = False
    return _global_session.post(url, **kwargs)

# 替换函数
requests.request = _patched_request
requests.get = _patched_get
requests.post = _patched_post
print("✅ requests 已修补")

# 步骤4: 设置环境变量
print("\n[4/5] 设置环境变量...")
os.environ['CURL_CA_BUNDLE'] = ''
os.environ['REQUESTS_CA_BUNDLE'] = ''
os.environ['SSL_CERT_FILE'] = ''
print("✅ 环境变量已设置")

# 步骤5: 导入并测试 AKShare
print("\n[5/5] 导入 AKShare...")
try:
    import akshare as ak
    print(f"✅ AKShare 版本: {ak.__version__}")
except Exception as e:
    print(f"❌ 导入失败: {e}")
    sys.exit(1)

# 测试数据获取
print("\n" + "=" * 60)
print("🧪 测试数据获取")
print("=" * 60)

tests = [
    ("A股列表", lambda: ak.stock_zh_a_spot_em()),
    ("指数列表", lambda: ak.stock_zh_index_spot_em()),
    ("沪深300成分股", lambda: ak.index_stock_cons_csindex(symbol="000300")),
]

success_count = 0
for name, func in tests:
    try:
        print(f"\n测试: {name}...")
        df = func()
        print(f"✅ 成功! 获取 {len(df)} 条数据")
        if len(df) > 0:
            cols = df.columns[:3].tolist()
            print(f"   列: {cols}")
            print(f"   示例: {df.head(1).to_dict('records')[0]}")
        success_count += 1
    except Exception as e:
        error_msg = str(e)
        if len(error_msg) > 150:
            error_msg = error_msg[:150] + "..."
        print(f"❌ 失败: {error_msg}")

print("\n" + "=" * 60)
print(f"✅ 测试完成: {success_count}/{len(tests)} 成功")
print("=" * 60)

if success_count == len(tests):
    print("\n🎉 AKShare SSL 问题已完全修复!")
    print("\n💡 使用方法:")
    print("   在你的代码开头添加:")
    print("   import sys")
    print("   sys.path.insert(0, 'backend')")
    print("   import akshare_deep_fix  # 导入此修复模块")
    print("   import akshare as ak")
elif success_count > 0:
    print(f"\n⚠️ 部分修复成功 ({success_count}/{len(tests)})")
else:
    print("\n❌ 修复失败,可能需要其他解决方案")
    print("\n💡 建议:")
    print("   1. 检查网络连接")
    print("   2. 检查防火墙设置")
    print("   3. 尝试使用 VPN 或代理")
    print("   4. 考虑使用其他数据源")
