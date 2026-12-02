# -*- coding: utf-8 -*-
"""
AKShare 最终修复方案
解决 SSL + 反爬虫问题
"""
import sys
import os

# 添加本地 AKShare 路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

print("=" * 60)
print("🔧 AKShare 最终修复方案")
print("=" * 60)

# 步骤1: 禁用 SSL 验证
print("\n[1/4] 禁用 SSL 验证...")
import ssl
import urllib3
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
ssl._create_default_https_context = ssl._create_unverified_context
os.environ['PYTHONHTTPSVERIFY'] = '0'
print("✅ SSL 验证已禁用")

# 步骤2: 修改 requests 默认 headers
print("\n[2/4] 配置请求 headers...")
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

# 创建重试策略
retry_strategy = Retry(
    total=3,
    backoff_factor=1,
    status_forcelist=[429, 500, 502, 503, 504],
)

# 创建自定义适配器
class CustomAdapter(HTTPAdapter):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
    
    def init_poolmanager(self, *args, **kwargs):
        import ssl
        from urllib3.util.ssl_ import create_urllib3_context
        
        context = create_urllib3_context()
        context.check_hostname = False
        context.verify_mode = ssl.CERT_NONE
        kwargs['ssl_context'] = context
        return super().init_poolmanager(*args, **kwargs)

# 创建全局 session
_session = requests.Session()
adapter = CustomAdapter(max_retries=retry_strategy)
_session.mount("http://", adapter)
_session.mount("https://", adapter)
_session.verify = False

# 设置默认 headers (模拟浏览器)
_session.headers.update({
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    'Accept-Encoding': 'gzip, deflate, br',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
})

# 替换 requests 的默认方法
_original_get = requests.get
_original_post = requests.post

def _patched_get(url, **kwargs):
    kwargs.setdefault('verify', False)
    kwargs.setdefault('timeout', 30)
    if 'headers' not in kwargs:
        kwargs['headers'] = _session.headers
    return _session.get(url, **kwargs)

def _patched_post(url, **kwargs):
    kwargs.setdefault('verify', False)
    kwargs.setdefault('timeout', 30)
    if 'headers' not in kwargs:
        kwargs['headers'] = _session.headers
    return _session.post(url, **kwargs)

requests.get = _patched_get
requests.post = _patched_post
print("✅ requests 已配置")

# 步骤3: 导入 AKShare
print("\n[3/4] 导入 AKShare...")
try:
    import akshare as ak
    print(f"✅ AKShare 版本: {ak.__version__}")
except Exception as e:
    print(f"❌ 导入失败: {e}")
    sys.exit(1)

# 步骤4: 测试数据获取
print("\n[4/4] 测试数据获取...")
print("=" * 60)

test_cases = [
    {
        'name': 'A股实时行情',
        'func': lambda: ak.stock_zh_a_spot_em(),
        'desc': '东方财富 - A股数据'
    },
    {
        'name': '指数实时行情',
        'func': lambda: ak.stock_zh_index_spot_em(),
        'desc': '东方财富 - 指数数据'
    },
    {
        'name': '沪深300成分股',
        'func': lambda: ak.index_stock_cons_csindex(symbol="000300"),
        'desc': '中证指数 - 成分股数据'
    },
    {
        'name': '上证指数历史',
        'func': lambda: ak.stock_zh_index_daily(symbol="sh000001"),
        'desc': '腾讯财经 - 历史数据'
    },
]

results = []
for test in test_cases:
    print(f"\n测试: {test['name']}")
    print(f"说明: {test['desc']}")
    try:
        df = test['func']()
        print(f"✅ 成功! 获取 {len(df)} 条数据")
        if len(df) > 0:
            print(f"   列数: {len(df.columns)}")
            print(f"   前3列: {df.columns[:3].tolist()}")
        results.append((test['name'], True, len(df)))
    except Exception as e:
        error_msg = str(e)
        if 'Max retries' in error_msg:
            print(f"❌ 连接被拒绝 (可能是反爬虫)")
        elif 'SSL' in error_msg:
            print(f"❌ SSL 错误")
        elif 'timeout' in error_msg.lower():
            print(f"❌ 超时")
        else:
            print(f"❌ 失败: {error_msg[:100]}")
        results.append((test['name'], False, 0))

# 总结
print("\n" + "=" * 60)
print("📊 测试结果总结")
print("=" * 60)

success_count = sum(1 for _, success, _ in results if success)
total_count = len(results)

for name, success, count in results:
    status = "✅" if success else "❌"
    print(f"{status} {name:20s} - {count:5d} 条数据" if success else f"{status} {name:20s} - 失败")

print(f"\n成功率: {success_count}/{total_count} ({success_count*100//total_count}%)")

if success_count == total_count:
    print("\n🎉 完美! 所有接口都正常工作!")
elif success_count > 0:
    print(f"\n⚠️ 部分成功! {success_count} 个接口可用")
    print("\n💡 建议:")
    print("   - 失败的接口可能有反爬虫限制")
    print("   - 可以使用成功的接口获取数据")
    print("   - 或者考虑使用付费 API")
else:
    print("\n❌ 所有接口都失败了")
    print("\n💡 可能的原因:")
    print("   1. 网络防火墙阻止了连接")
    print("   2. 数据源网站升级了反爬虫机制")
    print("   3. IP 被临时封禁")
    print("\n💡 解决方案:")
    print("   1. 使用系统数据库中的数据 (推荐)")
    print("   2. 使用 VPN 或代理")
    print("   3. 使用付费数据源 (Tushare, JQData)")

print("\n" + "=" * 60)
