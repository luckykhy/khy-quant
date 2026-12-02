"""
特征工程 - 从原始数据中提取和构造特征
"""

import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler, LabelEncoder
import warnings
warnings.filterwarnings('ignore')


class FeatureEngineer:
    """特征工程师"""
    
    def __init__(self):
        """初始化"""
        self.scaler = StandardScaler()
        self.label_encoders = {}
        
    def engineer_features(self, data):
        """
        特征工程主函数
        
        Args:
            data: 原始数据DataFrame
            
        Returns:
            DataFrame: 工程化后的特征数据
        """
        print("🔧 开始特征工程...")
        
        df = data.copy()
        
        # 1. 价格相关特征
        df = self._add_price_features(df)
        
        # 2. 技术指标特征
        df = self._add_technical_features(df)
        
        # 3. 趋势特征
        df = self._add_trend_features(df)
        
        # 4. 波动率特征
        df = self._add_volatility_features(df)
        
        # 5. 成交量特征
        df = self._add_volume_features(df)
        
        # 6. 时间特征
        df = self._add_time_features(df)
        
        # 7. 交叉特征
        df = self._add_cross_features(df)
        
        print(f"✅ 特征工程完成，共生成 {len(df.columns)} 个特征")
        
        return df
    
    def _add_price_features(self, df):
        """添加价格相关特征"""
        if 'close' in df.columns and 'open' in df.columns:
            # 涨跌幅
            df['price_change'] = (df['close'] - df['open']) / df['open'] * 100
            
            # 振幅
            if 'high' in df.columns and 'low' in df.columns:
                df['amplitude'] = (df['high'] - df['low']) / df['open'] * 100
            
            # 上影线比例
            if 'high' in df.columns:
                df['upper_shadow'] = (df['high'] - df[['open', 'close']].max(axis=1)) / df['open'] * 100
            
            # 下影线比例
            if 'low' in df.columns:
                df['lower_shadow'] = (df[['open', 'close']].min(axis=1) - df['low']) / df['open'] * 100
        
        return df
    
    def _add_technical_features(self, df):
        """添加技术指标特征"""
        # MACD相关
        if 'macd' in df.columns and 'macd_signal' in df.columns:
            df['macd_diff'] = df['macd'] - df['macd_signal']
            df['macd_cross'] = (df['macd'] > df['macd_signal']).astype(int)
        
        # RSI相关
        if 'rsi' in df.columns:
            df['rsi_overbought'] = (df['rsi'] > 70).astype(int)
            df['rsi_oversold'] = (df['rsi'] < 30).astype(int)
            df['rsi_neutral'] = ((df['rsi'] >= 30) & (df['rsi'] <= 70)).astype(int)
        
        # KDJ相关
        if all(col in df.columns for col in ['kdj_k', 'kdj_d', 'kdj_j']):
            df['kdj_cross'] = (df['kdj_k'] > df['kdj_d']).astype(int)
            df['kdj_overbought'] = (df['kdj_j'] > 100).astype(int)
            df['kdj_oversold'] = (df['kdj_j'] < 0).astype(int)
        
        return df
    
    def _add_trend_features(self, df):
        """添加趋势特征"""
        # 均线趋势
        if all(col in df.columns for col in ['ma5', 'ma10', 'ma20']):
            df['ma_trend_short'] = (df['ma5'] > df['ma10']).astype(int)
            df['ma_trend_medium'] = (df['ma10'] > df['ma20']).astype(int)
            df['ma_golden_cross'] = ((df['ma5'] > df['ma10']) & (df['ma10'] > df['ma20'])).astype(int)
            df['ma_death_cross'] = ((df['ma5'] < df['ma10']) & (df['ma10'] < df['ma20'])).astype(int)
        
        # 价格相对均线位置
        if 'close' in df.columns and 'ma20' in df.columns:
            df['price_to_ma20'] = (df['close'] - df['ma20']) / df['ma20'] * 100
        
        return df
    
    def _add_volatility_features(self, df):
        """添加波动率特征"""
        if 'close' in df.columns:
            # 按股票代码分组计算
            if 'stock_code' in df.columns:
                df['volatility_5d'] = df.groupby('stock_code')['close'].transform(
                    lambda x: x.pct_change().rolling(5).std() * 100
                )
                df['volatility_20d'] = df.groupby('stock_code')['close'].transform(
                    lambda x: x.pct_change().rolling(20).std() * 100
                )
        
        return df
    
    def _add_volume_features(self, df):
        """添加成交量特征"""
        if 'volume' in df.columns and 'stock_code' in df.columns:
            # 成交量变化率
            df['volume_change'] = df.groupby('stock_code')['volume'].pct_change() * 100
            
            # 成交量相对均值
            df['volume_ratio_5d'] = df.groupby('stock_code')['volume'].transform(
                lambda x: x / x.rolling(5).mean()
            )
            df['volume_ratio_20d'] = df.groupby('stock_code')['volume'].transform(
                lambda x: x / x.rolling(20).mean()
            )
        
        return df
    
    def _add_time_features(self, df):
        """添加时间特征"""
        if 'date' in df.columns:
            df['date'] = pd.to_datetime(df['date'])
            df['day_of_week'] = df['date'].dt.dayofweek
            df['day_of_month'] = df['date'].dt.day
            df['month'] = df['date'].dt.month
            df['quarter'] = df['date'].dt.quarter
            
            # 是否月初/月末
            df['is_month_start'] = df['date'].dt.is_month_start.astype(int)
            df['is_month_end'] = df['date'].dt.is_month_end.astype(int)
        
        return df
    
    def _add_cross_features(self, df):
        """添加交叉特征"""
        # 价格 × 成交量
        if 'close' in df.columns and 'volume' in df.columns:
            df['price_volume'] = df['close'] * df['volume']
        
        # RSI × MACD
        if 'rsi' in df.columns and 'macd' in df.columns:
            df['rsi_macd'] = df['rsi'] * df['macd']
        
        return df
    
    def select_features(self, df, feature_list=None):
        """
        选择特征
        
        Args:
            df: 数据DataFrame
            feature_list: 要选择的特征列表，None表示自动选择
            
        Returns:
            DataFrame: 选择后的特征
        """
        if feature_list is None:
            # 自动选择数值型特征
            numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
            
            # 排除标签列
            exclude_cols = ['label_5d', 'label_10d', 'return_5d', 'return_10d']
            feature_list = [col for col in numeric_cols if col not in exclude_cols]
        
        # 确保所有特征都存在
        available_features = [col for col in feature_list if col in df.columns]
        
        if len(available_features) < len(feature_list):
            missing = set(feature_list) - set(available_features)
            print(f"⚠️ 缺少特征: {missing}")
        
        return df[available_features]
    
    def normalize_features(self, X_train, X_test=None):
        """
        标准化特征
        
        Args:
            X_train: 训练集特征
            X_test: 测试集特征（可选）
            
        Returns:
            标准化后的特征
        """
        print("📊 标准化特征...")
        
        # 填充缺失值
        X_train = X_train.fillna(0)
        
        # 标准化
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_train_scaled = pd.DataFrame(X_train_scaled, columns=X_train.columns, index=X_train.index)
        
        if X_test is not None:
            X_test = X_test.fillna(0)
            X_test_scaled = self.scaler.transform(X_test)
            X_test_scaled = pd.DataFrame(X_test_scaled, columns=X_test.columns, index=X_test.index)
            return X_train_scaled, X_test_scaled
        
        return X_train_scaled


if __name__ == '__main__':
    # 测试特征工程
    from data_collector import DataCollector
    
    # 加载数据
    collector = DataCollector()
    data = collector.load_data('./data/training_data.csv')
    
    # 特征工程
    engineer = FeatureEngineer()
    features = engineer.engineer_features(data)
    
    print(f"\n✅ 特征工程完成！")
    print(f"原始特征数: {len(data.columns)}")
    print(f"工程后特征数: {len(features.columns)}")
    print(f"\n新增特征:")
    new_features = set(features.columns) - set(data.columns)
    for feat in sorted(new_features):
        print(f"  - {feat}")
