# -*- coding: utf-8 -*-
"""
测试网络连接到 AKShare 数据源
"""
import socket
import requests
import ssl
import urllib3

urllib3.disable_warnings()

print("=" * 60)
print("🌐 测试网络连接")
print("=" * 60)

# 测试的主机列表
hosts = [
    ("东方财富1", "82.push2.eastmoney.com", 443),
    ("东方财富2", "48.push2.eastmoney.com", 443),
    ("中证指数", "oss-ch.csindex.com.cn", 443),
    ("新浪财经", "hq.sinajs.cn", 80),
]

print("\n[1] TCP 连接测试")
print("-" * 60)
for name, host, port in hosts:
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(5)
        result = sock.connect_ex((host, port))
        sock.close()
        
        if result == 0:
            print(f"✅ {name:15s} ({host}:{port}) - 可连接")
        else:
            print(f"❌ {name:15s} ({host}:{port}) - 无法连接 (错误码: {result})")
    except Exception as e:
        print(f"❌ {name:15s} ({host}:{port}) - 异常: {e}")

print("\n[2] HTTP/HTTPS 请求测试")
print("-" * 60)

# 测试 URL
test_urls = [
    ("东方财富API", "https://82.push2.eastmoney.com/api/qt/clist/get?pn=1&pz=10&po=1&np=1&ut=bd1d9ddb04089700cf9c27f6f7426281&fltt=2&invt=2&fid=f12&fs=m%3A0+t%3A6&fields=f12,f14"),
    ("中证指数", "https://oss-ch.csindex.com.cn/static/html/csindex/public/uploads/file/autofile/cons/000300cons.xls"),
    ("新浪财经", "http://hq.sinajs.cn/list=sh000001"),
]

for name, url in test_urls:
    try:
        print(f"\n测试: {name}")
        print(f"URL: {url[:80]}...")
        
        response = requests.get(
            url, 
            timeout=10,
            verify=False,
            headers={
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        )
        
        print(f"✅ 状态码: {response.status_code}")
        print(f"   内容长度: {len(response.content)} 字节")
        print(f"   内容类型: {response.headers.get('Content-Type', 'unknown')}")
        
        # 显示部分内容
        content_preview = str(response.content[:200])
        print(f"   内容预览: {content_preview}...")
        
    except requests.exceptions.SSLError as e:
        print(f"❌ SSL 错误: {str(e)[:150]}")
    except requests.exceptions.Timeout as e:
        print(f"❌ 超时: {str(e)[:150]}")
    except requests.exceptions.ConnectionError as e:
        print(f"❌ 连接错误: {str(e)[:150]}")
    except Exception as e:
        print(f"❌ 其他错误: {str(e)[:150]}")

print("\n[3] DNS 解析测试")
print("-" * 60)
for name, host, port in hosts:
    try:
        ip = socket.gethostbyname(host)
        print(f"✅ {name:15s} {host:30s} -> {ip}")
    except Exception as e:
        print(f"❌ {name:15s} {host:30s} -> DNS 解析失败: {e}")

print("\n" + "=" * 60)
print("测试完成")
print("=" * 60)

print("\n💡 诊断建议:")
print("   - 如果 TCP 连接失败: 检查防火墙或网络设置")
print("   - 如果 DNS 解析失败: 检查 DNS 服务器设置")
print("   - 如果 SSL 错误: 尝试使用代理或 VPN")
print("   - 如果超时: 增加超时时间或检查网络速度")
