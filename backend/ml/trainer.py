"""
模型训练器 - 训练6个智能体分析师
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import GaussianNB
from sklearn.neural_network import MLPClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, classification_report
import xgboost as xgb
import lightgbm as lgb
import joblib
import os
from datetime import datetime
from tqdm import tqdm
import warnings
warnings.filterwarnings('ignore')


class AgentTrainer:
    """智能体训练器"""
    
    def __init__(self, config=None):
        """初始化"""
        self.config = config or self._get_default_config()
        self.models = {}
        self.training_history = {}
        
    def _get_default_config(self):
        """获取默认配置"""
        return {
            'models': {
                'market_analyst': {
                    'type': 'random_forest',
                    'params': {'n_estimators': 100, 'max_depth': 10, 'random_state': 42, 'n_jobs': -1}
                },
                'technical_analyst': {
                    'type': 'xgboost',
                    'params': {'n_estimators': 100, 'max_depth': 6, 'learning_rate': 0.1, 'random_state': 42}
                },
                'fundamental_analyst': {
                    'type': 'lightgbm',
                    'params': {'n_estimators': 100, 'max_depth': 8, 'learning_rate': 0.1, 'random_state': 42}
                },
                'news_analyst': {
                    'type': 'naive_bayes',
                    'params': {}
                },
                'risk_analyst': {
                    'type': 'logistic_regression',
                    'params': {'C': 1.0, 'max_iter': 1000, 'random_state': 42, 'n_jobs': -1}
                },
                'strategy_analyst': {
                    'type': 'mlp',
                    'params': {'hidden_layer_sizes': (64, 32, 16), 'max_iter': 500, 'random_state': 42}
                }
            }
        }
    
    def train_all_agents(self, X_train, y_train, X_test=None, y_test=None):
        """
        训练所有智能体
        
        Args:
            X_train: 训练特征
            y_train: 训练标签
            X_test: 测试特征（可选）
            y_test: 测试标签（可选）
        """
        print("🚀 开始训练6个智能体分析师...")
        print("=" * 60)
        
        agents = list(self.config['models'].keys())
        
        for i, agent_name in enumerate(agents, 1):
            print(f"\n[{i}/6] 训练 {agent_name}...")
            print("-" * 60)
            
            try:
                # 训练单个智能体
                model, metrics = self.train_single_agent(
                    agent_name, X_train, y_train, X_test, y_test
                )
                
                # 保存模型和指标
                self.models[agent_name] = model
                self.training_history[agent_name] = metrics
                
                print(f"✅ {agent_name} 训练完成！")
                print(f"   准确率: {metrics['accuracy']:.4f}")
                print(f"   精确率: {metrics['precision']:.4f}")
                print(f"   召回率: {metrics['recall']:.4f}")
                print(f"   F1分数: {metrics['f1_score']:.4f}")
                
            except Exception as e:
                print(f"❌ {agent_name} 训练失败: {str(e)}")
                continue
        
        print("\n" + "=" * 60)
        print("🎉 所有智能体训练完成！")
        self._print_summary()
    
    def train_single_agent(self, agent_name, X_train, y_train, X_test=None, y_test=None):
        """
        训练单个智能体
        
        Args:
            agent_name: 智能体名称
            X_train: 训练特征
            y_train: 训练标签
            X_test: 测试特征
            y_test: 测试标签
            
        Returns:
            model: 训练好的模型
            metrics: 评估指标
        """
        config = self.config['models'][agent_name]
        model_type = config['type']
        params = config['params']
        
        # 创建模型
        model = self._create_model(model_type, params)
        
        # 训练模型
        print(f"   模型类型: {model_type}")
        print(f"   训练样本数: {len(X_train)}")
        
        model.fit(X_train, y_train)
        
        # 评估模型
        metrics = {}
        
        # 训练集评估
        y_train_pred = model.predict(X_train)
        metrics['train_accuracy'] = accuracy_score(y_train, y_train_pred)
        
        # 测试集评估
        if X_test is not None and y_test is not None:
            y_test_pred = model.predict(X_test)
            metrics['accuracy'] = accuracy_score(y_test, y_test_pred)
            metrics['precision'] = precision_score(y_test, y_test_pred, average='weighted', zero_division=0)
            metrics['recall'] = recall_score(y_test, y_test_pred, average='weighted', zero_division=0)
            metrics['f1_score'] = f1_score(y_test, y_test_pred, average='weighted', zero_division=0)
        else:
            # 使用训练集指标
            metrics['accuracy'] = metrics['train_accuracy']
            metrics['precision'] = precision_score(y_train, y_train_pred, average='weighted', zero_division=0)
            metrics['recall'] = recall_score(y_train, y_train_pred, average='weighted', zero_division=0)
            metrics['f1_score'] = f1_score(y_train, y_train_pred, average='weighted', zero_division=0)
        
        return model, metrics
    
    def _create_model(self, model_type, params):
        """创建模型"""
        if model_type == 'random_forest':
            return RandomForestClassifier(**params)
        elif model_type == 'xgboost':
            return xgb.XGBClassifier(**params, use_label_encoder=False, eval_metric='logloss')
        elif model_type == 'lightgbm':
            return lgb.LGBMClassifier(**params, verbose=-1)
        elif model_type == 'naive_bayes':
            return GaussianNB(**params)
        elif model_type == 'logistic_regression':
            return LogisticRegression(**params)
        elif model_type == 'mlp':
            return MLPClassifier(**params)
        else:
            raise ValueError(f"不支持的模型类型: {model_type}")
    
    def _print_summary(self):
        """打印训练总结"""
        print("\n📊 训练总结:")
        print("-" * 60)
        
        for agent_name, metrics in self.training_history.items():
            print(f"\n{agent_name}:")
            print(f"  准确率: {metrics['accuracy']:.4f}")
            print(f"  精确率: {metrics['precision']:.4f}")
            print(f"  召回率: {metrics['recall']:.4f}")
            print(f"  F1分数: {metrics['f1_score']:.4f}")
    
    def save_models(self, save_dir='./models'):
        """保存所有模型"""
        os.makedirs(save_dir, exist_ok=True)
        
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        
        print(f"\n💾 保存模型到: {save_dir}")
        
        for agent_name, model in self.models.items():
            # 保存模型
            model_path = os.path.join(save_dir, f'{agent_name}_{timestamp}.joblib')
            joblib.dump(model, model_path)
            print(f"  ✅ {agent_name}: {model_path}")
            
            # 同时保存一个最新版本（不带时间戳）
            latest_path = os.path.join(save_dir, f'{agent_name}_latest.joblib')
            joblib.dump(model, latest_path)
        
        # 保存训练历史
        history_path = os.path.join(save_dir, f'training_history_{timestamp}.joblib')
        joblib.dump(self.training_history, history_path)
        
        print(f"\n✅ 所有模型已保存！")
    
    def load_models(self, save_dir='./models'):
        """加载所有模型"""
        print(f"📂 从 {save_dir} 加载模型...")
        
        agents = list(self.config['models'].keys())
        
        for agent_name in agents:
            model_path = os.path.join(save_dir, f'{agent_name}_latest.joblib')
            
            if os.path.exists(model_path):
                self.models[agent_name] = joblib.load(model_path)
                print(f"  ✅ {agent_name}")
            else:
                print(f"  ⚠️ {agent_name}: 模型文件不存在")
        
        print("✅ 模型加载完成！")
    
    def predict(self, X, agent_name=None):
        """
        使用模型进行预测
        
        Args:
            X: 特征数据
            agent_name: 智能体名称，None表示使用所有智能体
            
        Returns:
            预测结果
        """
        if agent_name:
            if agent_name not in self.models:
                raise ValueError(f"智能体 {agent_name} 未训练")
            return self.models[agent_name].predict(X)
        else:
            # 所有智能体预测
            predictions = {}
            for name, model in self.models.items():
                predictions[name] = model.predict(X)
            return predictions


if __name__ == '__main__':
    # 测试训练器
    from data_collector import DataCollector
    from feature_engineer import FeatureEngineer
    
    print("🤖 智能体训练系统测试")
    print("=" * 60)
    
    # 1. 加载数据
    print("\n1️⃣ 加载数据...")
    collector = DataCollector()
    
    if not os.path.exists('./data/training_data.csv'):
        print("   生成示例数据...")
        data = collector.collect_historical_data(days=180)
        collector.save_data(data, './data/training_data.csv')
    else:
        data = collector.load_data('./data/training_data.csv')
    
    # 2. 特征工程
    print("\n2️⃣ 特征工程...")
    engineer = FeatureEngineer()
    features = engineer.engineer_features(data)
    
    # 3. 准备训练数据
    print("\n3️⃣ 准备训练数据...")
    
    # 选择特征
    feature_cols = [col for col in features.columns 
                   if col not in ['date', 'stock_code', 'label_5d', 'label_10d', 'return_5d']]
    X = features[feature_cols].fillna(0)
    y = features['label_5d'].fillna(0).astype(int)
    
    # 划分训练集和测试集
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    # 标准化
    X_train, X_test = engineer.normalize_features(X_train, X_test)
    
    print(f"   训练集: {X_train.shape}")
    print(f"   测试集: {X_test.shape}")
    
    # 4. 训练模型
    print("\n4️⃣ 训练智能体...")
    trainer = AgentTrainer()
    trainer.train_all_agents(X_train, y_train, X_test, y_test)
    
    # 5. 保存模型
    print("\n5️⃣ 保存模型...")
    trainer.save_models()
    
    print("\n" + "=" * 60)
    print("🎉 训练完成！")
    print("\n💡 提示:")
    print("  - 模型已保存到 ./models 目录")
    print("  - 可以使用 trainer.load_models() 加载模型")
    print("  - 可以使用 trainer.predict(X) 进行预测")
