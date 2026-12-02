# -*- coding: utf-8 -*-
"""
使用 AKShare 定期更新数据到数据库
自动更新指数成分股和历史K线数据
"""
import sys
import os
from datetime import datetime, timedelta

# 添加 AKShare 路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '数据源', 'akshare-main'))

# 应用 SSL 修复
import ssl
import urllib3
urllib3.disable_warnings()
ssl._create_default_https_context = ssl._create_unverified_context

# 导入依赖
import akshare as ak
import psycopg2
from psycopg2.extras import execute_values
from dotenv import load_dotenv

# 加载环境变量
load_dotenv()

# 数据库配置
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 5432)),
    'database': os.getenv('DB_NAME', 'quant_trading'),
    'user': os.getenv('DB_USER', 'postgres'),
    'password': os.getenv('DB_PASSWORD', 'postgres')
}

print("=" * 70)
print("📊 AKShare 数据更新工具")
print("=" * 70)
print(f"开始时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print(f"数据库: {DB_CONFIG['host']}:{DB_CONFIG['port']}/{DB_CONFIG['database']}")
print("=" * 70)

def get_db_connection():
    """获取数据库连接"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        return conn
    except Exception as e:
        print(f"❌ 数据库连接失败: {e}")
        return None

def update_index_constituents():
    """更新指数成分股到数据库"""
    print("\n[1] 更新指数成分股")
    print("-" * 70)
    
    # 要更新的指数列表
    indices = [
        ('000300', '沪深300'),
        ('000016', '上证50'),
        ('000905', '中证500'),
        ('000852', '中证1000'),
    ]
    
    conn = get_db_connection()
    if not conn:
        return False
    
    cursor = conn.cursor()
    total_updated = 0
    
    for index_code, index_name in indices:
        try:
            print(f"\n  获取 {index_name} ({index_code}) 成分股...")
            df = ak.index_stock_cons_csindex(symbol=index_code)
            
            if df.empty:
                print(f"  ⚠️ 未获取到数据")
                continue
            
            print(f"  ✅ 获取 {len(df)} 条数据")
            
            # 更新到数据库
            updated = 0
            for _, row in df.iterrows():
                stock_code = row['成分券代码']
                stock_name = row['成分券名称']
                exchange = '深圳' if stock_code.startswith(('0', '3')) else '上海'
                
                # 检查是否存在
                cursor.execute(
                    "SELECT id FROM instruments WHERE symbol = %s",
                    (stock_code,)
                )
                
                if cursor.fetchone():
                    # 更新
                    cursor.execute(
                        """UPDATE instruments 
                           SET name = %s, exchange = %s, updated_at = NOW()
                           WHERE symbol = %s""",
                        (stock_name, exchange, stock_code)
                    )
                else:
                    # 插入
                    cursor.execute(
                        """INSERT INTO instruments (symbol, name, type, exchange, created_at, updated_at)
                           VALUES (%s, %s, 'stock', %s, NOW(), NOW())""",
                        (stock_code, stock_name, exchange)
                    )
                updated += 1
            
            conn.commit()
            total_updated += updated
            print(f"  ✅ 更新 {updated} 条记录到数据库")
            
        except Exception as e:
            print(f"  ❌ 失败: {str(e)[:100]}")
            conn.rollback()
    
    cursor.close()
    conn.close()
    
    print(f"\n  📊 总计更新: {total_updated} 条记录")
    return total_updated > 0

def update_index_history():
    """更新指数历史数据到数据库"""
    print("\n[2] 更新指数历史数据")
    print("-" * 70)
    
    # 要更新的指数列表
    indices = [
        ('sh000001', '上证指数', '000001'),
        ('sz399001', '深证成指', '399001'),
        ('sz399006', '创业板指', '399006'),
        ('sh000300', '沪深300', '000300'),
    ]
    
    conn = get_db_connection()
    if not conn:
        return False
    
    cursor = conn.cursor()
    total_updated = 0
    
    # 获取最近30天的数据
    end_date = datetime.now()
    start_date = end_date - timedelta(days=30)
    
    for ak_symbol, index_name, db_symbol in indices:
        try:
            print(f"\n  获取 {index_name} ({ak_symbol}) 历史数据...")
            df = ak.stock_zh_index_daily(symbol=ak_symbol)
            
            if df.empty:
                print(f"  ⚠️ 未获取到数据")
                continue
            
            # 只取最近30天
            df['date'] = pd.to_datetime(df['date'])
            df_recent = df[df['date'] >= start_date]
            
            print(f"  ✅ 获取 {len(df_recent)} 条数据 (最近30天)")
            
            # 更新到数据库
            updated = 0
            for _, row in df_recent.iterrows():
                trade_date = row['date'].strftime('%Y-%m-%d')
                
                # 检查是否存在
                cursor.execute(
                    """SELECT id FROM kline_data 
                       WHERE symbol = %s AND period = 'daily' AND date = %s""",
                    (db_symbol, trade_date)
                )
                
                if cursor.fetchone():
                    # 更新
                    cursor.execute(
                        """UPDATE kline_data 
                           SET open = %s, high = %s, low = %s, close = %s, 
                               volume = %s, updated_at = NOW()
                           WHERE symbol = %s AND period = 'daily' AND date = %s""",
                        (float(row['open']), float(row['high']), float(row['low']),
                         float(row['close']), float(row['volume']), 
                         db_symbol, trade_date)
                    )
                else:
                    # 插入
                    cursor.execute(
                        """INSERT INTO kline_data 
                           (symbol, period, date, open, high, low, close, volume, created_at, updated_at)
                           VALUES (%s, 'daily', %s, %s, %s, %s, %s, %s, NOW(), NOW())""",
                        (db_symbol, trade_date, float(row['open']), float(row['high']),
                         float(row['low']), float(row['close']), float(row['volume']))
                    )
                updated += 1
            
            conn.commit()
            total_updated += updated
            print(f"  ✅ 更新 {updated} 条K线数据到数据库")
            
        except Exception as e:
            print(f"  ❌ 失败: {str(e)[:100]}")
            conn.rollback()
    
    cursor.close()
    conn.close()
    
    print(f"\n  📊 总计更新: {total_updated} 条K线记录")
    return total_updated > 0

def update_stock_list():
    """更新A股列表 (使用可用接口)"""
    print("\n[3] 更新A股列表 (从指数成分股)")
    print("-" * 70)
    
    conn = get_db_connection()
    if not conn:
        return False
    
    cursor = conn.cursor()
    
    # 统计更新前的数量
    cursor.execute("SELECT COUNT(*) FROM instruments WHERE type = 'stock'")
    before_count = cursor.fetchone()[0]
    print(f"  更新前: {before_count} 只股票")
    
    # 从多个指数获取股票列表
    all_stocks = set()
    
    indices = [
        ('000300', '沪深300'),
        ('000016', '上证50'),
        ('000905', '中证500'),
        ('000852', '中证1000'),
    ]
    
    for index_code, index_name in indices:
        try:
            df = ak.index_stock_cons_csindex(symbol=index_code)
            for _, row in df.iterrows():
                all_stocks.add((row['成分券代码'], row['成分券名称']))
        except:
            pass
    
    print(f"  从指数获取: {len(all_stocks)} 只不重复股票")
    
    # 更新到数据库
    updated = 0
    for stock_code, stock_name in all_stocks:
        exchange = '深圳' if stock_code.startswith(('0', '3')) else '上海'
        
        cursor.execute(
            "SELECT id FROM instruments WHERE symbol = %s",
            (stock_code,)
        )
        
        if cursor.fetchone():
            cursor.execute(
                """UPDATE instruments 
                   SET name = %s, exchange = %s, updated_at = NOW()
                   WHERE symbol = %s""",
                (stock_name, exchange, stock_code)
            )
        else:
            cursor.execute(
                """INSERT INTO instruments (symbol, name, type, exchange, created_at, updated_at)
                   VALUES (%s, %s, 'stock', %s, NOW(), NOW())""",
                (stock_code, stock_name, exchange)
            )
        updated += 1
    
    conn.commit()
    
    # 统计更新后的数量
    cursor.execute("SELECT COUNT(*) FROM instruments WHERE type = 'stock'")
    after_count = cursor.fetchone()[0]
    
    cursor.close()
    conn.close()
    
    print(f"  更新后: {after_count} 只股票 (新增 {after_count - before_count} 只)")
    print(f"  ✅ 处理 {updated} 条记录")
    
    return True

def main():
    """主函数"""
    success_count = 0
    
    # 1. 更新指数成分股
    if update_index_constituents():
        success_count += 1
    
    # 2. 更新指数历史数据
    if update_index_history():
        success_count += 1
    
    # 3. 更新A股列表
    if update_stock_list():
        success_count += 1
    
    # 总结
    print("\n" + "=" * 70)
    print("📊 更新完成")
    print("=" * 70)
    print(f"完成时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"成功任务: {success_count}/3")
    
    if success_count == 3:
        print("✅ 所有数据更新成功!")
    elif success_count > 0:
        print(f"⚠️ 部分数据更新成功 ({success_count}/3)")
    else:
        print("❌ 数据更新失败")
    
    print("=" * 70)
    
    return success_count > 0

if __name__ == "__main__":
    import pandas as pd
    
    try:
        success = main()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        print("\n\n⚠️ 用户中断")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n❌ 发生错误: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
