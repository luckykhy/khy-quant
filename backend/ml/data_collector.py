"""
数据收集器 - 从系统中收集训练数据
"""

import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import sys
import os

# 添加父目录到路径
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

class DataCollector:
    """数据收集器"""
    
    def __init__(self, db_config=None):
        """初始化"""
        self.db_config = db_config or self._get_default_db_config()
        
    def _get_default_db_config(self):
        """获取默认数据库配置"""
        return {
            'host': 'localhost',
            'port': 5432,
            'database': 'khy_quant',
            'user': 'postgres',
            'password': 'postgres'
        }
    
    def collect_historical_data(self, days=365):
        """
        收集历史数据
        
        Args:
            days: 收集多少天的历史数据
            
        Returns:
            DataFrame: 包含特征和标签的数据
        """
        print(f"📊 开始收集最近 {days} 天的历史数据...")
        
        # 这里模拟数据收集，实际应该从数据库读取
        # 你需要根据实际情况修改这部分代码
        
        data = self._generate_sample_data(days)
        
        print(f"✅ 成功收集 {len(data)} 条数据")
        return data
    
    def _generate_sample_data(self, days):
        """
        生成示例数据（用于演示）
        实际使用时应该从数据库读取真实数据
        """
        np.random.seed(42)
        
        # 生成日期范围
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        dates = pd.date_range(start=start_date, end=end_date, freq='D')
        
        # 生成股票代码列表
        stock_codes = [f'sh{600000+i:06d}' for i in range(100)]
        
        data_list = []
        
        for date in dates:
            for stock_code in stock_codes:
                # 生成随机特征
                record = {
                    'date': date,
                    'stock_code': stock_code,
                    
                    # 价格数据
                    'open': np.random.uniform(10, 100),
                    'high': np.random.uniform(10, 100),
                    'low': np.random.uniform(10, 100),
                    'close': np.random.uniform(10, 100),
                    'volume': np.random.uniform(1000000, 100000000),
                    
                    # 技术指标
                    'ma5': np.random.uniform(10, 100),
                    'ma10': np.random.uniform(10, 100),
                    'ma20': np.random.uniform(10, 100),
                    'ma60': np.random.uniform(10, 100),
                    'macd': np.random.uniform(-5, 5),
                    'macd_signal': np.random.uniform(-5, 5),
                    'macd_hist': np.random.uniform(-2, 2),
                    'rsi': np.random.uniform(0, 100),
                    'kdj_k': np.random.uniform(0, 100),
                    'kdj_d': np.random.uniform(0, 100),
                    'kdj_j': np.random.uniform(0, 100),
                    
                    # 基本面数据
                    'pe_ratio': np.random.uniform(5, 50),
                    'pb_ratio': np.random.uniform(0.5, 10),
                    'roe': np.random.uniform(0, 30),
                    
                    # 标签（未来5天涨跌）
                    'label_5d': np.random.choice([0, 1], p=[0.5, 0.5]),  # 0=跌，1=涨
                    'label_10d': np.random.choice([0, 1], p=[0.5, 0.5]),
                    'return_5d': np.random.uniform(-10, 10),  # 未来5天收益率
                }
                
                data_list.append(record)
        
        df = pd.DataFrame(data_list)
        return df
    
    def save_data(self, data, filepath):
        """保存数据到文件"""
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        data.to_csv(filepath, index=False)
        print(f"💾 数据已保存到: {filepath}")
    
    def load_data(self, filepath):
        """从文件加载数据"""
        if not os.path.exists(filepath):
            raise FileNotFoundError(f"数据文件不存在: {filepath}")
        
        data = pd.read_csv(filepath)
        print(f"📂 已加载数据: {len(data)} 条记录")
        return data


if __name__ == '__main__':
    # 测试数据收集
    collector = DataCollector()
    
    # 收集数据
    data = collector.collect_historical_data(days=365)
    
    # 保存数据
    collector.save_data(data, './data/training_data.csv')
    
    print("\n✅ 数据收集完成！")
    print(f"数据形状: {data.shape}")
    print(f"\n前5条数据:")
    print(data.head())
