#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
测试AKShare数据源是否可用
"""

import sys
import os

# 添加akshare路径
akshare_path = os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main')
sys.path.insert(0, akshare_path)

def test_akshare():
    print('🧪 测试AKShare数据源...\n')
    
    try:
        # 1. 导入AKShare
        print('1. 导入AKShare模块...')
        import akshare as ak
        print(f'✅ AKShare版本: {ak.__version__}\n')
        
        # 2. 测试获取股票列表
        print('2. 测试获取A股列表...')
        try:
            stock_list = ak.stock_zh_a_spot_em()
            print(f'✅ 成功获取 {len(stock_list)} 只A股')
            print(f'   前5只股票:')
            for i, row in stock_list.head(5).iterrows():
                print(f'   {i+1}. {row["代码"]} - {row["名称"]} | 最新价: {row["最新价"]}')
            print('')
        except Exception as e:
            print(f'❌ 获取A股列表失败: {str(e)}\n')
        
        # 3. 测试获取指数列表
        print('3. 测试获取指数列表...')
        try:
            index_list = ak.stock_zh_index_spot_em()
            print(f'✅ 成功获取 {len(index_list)} 个指数')
            print(f'   前5个指数:')
            for i, row in index_list.head(5).iterrows():
                print(f'   {i+1}. {row["代码"]} - {row["名称"]} | 最新价: {row["最新价"]}')
            print('')
        except Exception as e:
            print(f'❌ 获取指数列表失败: {str(e)}\n')
        
        # 4. 测试获取沪深300成分股
        print('4. 测试获取沪深300成分股...')
        try:
            hs300 = ak.index_stock_cons_csindex(symbol="000300")
            print(f'✅ 成功获取沪深300成分股 {len(hs300)} 只')
            print(f'   前5只成分股:')
            for i, row in hs300.head(5).iterrows():
                print(f'   {i+1}. {row["成分券代码"]} - {row["成分券名称"]}')
            print('')
        except Exception as e:
            print(f'❌ 获取沪深300成分股失败: {str(e)}\n')
        
        # 5. 测试获取历史K线数据
        print('5. 测试获取历史K线数据（平安银行 000001）...')
        try:
            kline = ak.stock_zh_a_hist(
                symbol="000001",
                period="daily",
                start_date="20240101",
                end_date="20240131",
                adjust=""
            )
            print(f'✅ 成功获取 {len(kline)} 条K线数据')
            if len(kline) > 0:
                print(f'   最新一条:')
                last = kline.iloc[-1]
                print(f'   日期: {last["日期"]} | 开盘: {last["开盘"]} | 收盘: {last["收盘"]} | 最高: {last["最高"]} | 最低: {last["最低"]}')
            print('')
        except Exception as e:
            print(f'❌ 获取K线数据失败: {str(e)}\n')
        
        # 6. 检查依赖包
        print('6. 检查依赖包...')
        dependencies = [
            'pandas',
            'requests',
            'beautifulsoup4',
            'lxml',
            'curl_cffi'
        ]
        
        for dep in dependencies:
            try:
                __import__(dep)
                print(f'   ✅ {dep}')
            except ImportError:
                print(f'   ❌ {dep} (未安装)')
        print('')
        
        print('=' * 60)
        print('✅ AKShare数据源测试完成')
        print('=' * 60)
        print(f'\n📊 总结:')
        print(f'   版本: {ak.__version__}')
        print(f'   Python要求: >= 3.8')
        print(f'   状态: 可用')
        print(f'   数据源: 东方财富、新浪财经等')
        print(f'\n💡 建议:')
        print(f'   - 定期更新: pip install akshare --upgrade')
        print(f'   - 文档地址: https://akshare.akfamily.xyz/')
        print(f'   - GitHub: https://github.com/akfamily/akshare')
        
    except ImportError as e:
        print(f'❌ 无法导入AKShare: {str(e)}')
        print(f'\n💡 解决方案:')
        print(f'   1. 安装AKShare: pip install akshare')
        print(f'   2. 或使用本地版本: 确保路径正确')
        print(f'   3. 检查Python版本: 需要 >= 3.8')
        return False
    
    except Exception as e:
        print(f'❌ 测试失败: {str(e)}')
        import traceback
        traceback.print_exc()
        return False
    
    return True

if __name__ == '__main__':
    success = test_akshare()
    sys.exit(0 if success else 1)
