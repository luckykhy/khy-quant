# -*- coding: utf-8 -*-
"""
AKShare SSL 证书问题的临时解决方案
在导入 akshare 之前运行此代码
"""
import sys
import os
import ssl
import warnings

# 添加本地 AKShare 路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

# 方案1: 禁用 SSL 验证 (不推荐用于生产环境)
def disable_ssl_verification():
    """完全禁用 SSL 证书验证"""
    try:
        # 禁用 SSL 警告
        import urllib3
        urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
        
        # 创建不验证证书的 SSL 上下文
        ssl._create_default_https_context = ssl._create_unverified_context
        
        # 设置环境变量
        os.environ['PYTHONHTTPSVERIFY'] = '0'
        os.environ['CURL_CA_BUNDLE'] = ''
        
        print("✅ SSL 验证已禁用")
        return True
    except Exception as e:
        print(f"❌ 禁用 SSL 验证失败: {e}")
        return False

# 方案2: 使用自定义 SSL 上下文
def use_custom_ssl_context():
    """使用自定义 SSL 上下文"""
    try:
        import certifi
        import urllib3
        
        # 使用 certifi 提供的证书
        http = urllib3.PoolManager(
            cert_reqs='CERT_REQUIRED',
            ca_certs=certifi.where()
        )
        
        print(f"✅ 使用 certifi 证书: {certifi.where()}")
        return True
    except Exception as e:
        print(f"❌ 配置自定义 SSL 上下文失败: {e}")
        return False

# 方案3: Monkey Patch requests 库
def patch_requests_ssl():
    """修补 requests 库以跳过 SSL 验证"""
    try:
        import requests
        from requests.adapters import HTTPAdapter
        from urllib3.util.ssl_ import create_urllib3_context
        
        class SSLAdapter(HTTPAdapter):
            def init_poolmanager(self, *args, **kwargs):
                context = create_urllib3_context()
                context.check_hostname = False
                context.verify_mode = ssl.CERT_NONE
                kwargs['ssl_context'] = context
                return super().init_poolmanager(*args, **kwargs)
        
        # 创建一个全局 session
        session = requests.Session()
        session.mount('https://', SSLAdapter())
        session.verify = False
        
        # 替换默认的 requests 方法
        requests.get = session.get
        requests.post = session.post
        
        print("✅ requests 库已修补")
        return True
    except Exception as e:
        print(f"❌ 修补 requests 库失败: {e}")
        return False

# 执行修复
def apply_ssl_fix(method='disable'):
    """
    应用 SSL 修复
    
    Parameters:
    -----------
    method : str
        'disable' - 完全禁用 SSL 验证 (最简单)
        'custom' - 使用自定义证书
        'patch' - 修补 requests 库
    """
    print("=" * 60)
    print("🔧 应用 AKShare SSL 修复...")
    print("=" * 60)
    
    if method == 'disable':
        return disable_ssl_verification()
    elif method == 'custom':
        return use_custom_ssl_context()
    elif method == 'patch':
        return patch_requests_ssl()
    else:
        print(f"❌ 未知的修复方法: {method}")
        return False

# 自动执行
if __name__ == "__main__":
    # 尝试所有方法
    methods = ['disable', 'patch', 'custom']
    
    for method in methods:
        print(f"\n尝试方法: {method}")
        if apply_ssl_fix(method):
            print(f"✅ 方法 {method} 成功")
            break
    
    # 测试 AKShare
    print("\n" + "=" * 60)
    print("🧪 测试 AKShare...")
    print("=" * 60)
    
    try:
        import akshare as ak
        print(f"✅ AKShare 版本: {ak.__version__}")
        
        # 测试获取数据
        print("\n测试获取A股列表...")
        df = ak.stock_zh_a_spot_em()
        print(f"✅ 成功获取 {len(df)} 条数据")
        print(f"   前3条: {df.head(3)[['代码', '名称']].to_dict('records')}")
        
    except Exception as e:
        print(f"❌ 测试失败: {str(e)[:200]}")
