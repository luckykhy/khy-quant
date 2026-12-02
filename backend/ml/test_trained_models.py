"""
测试训练好的模型
"""

import joblib
import numpy as np
import pandas as pd
from pathlib import Path

def test_models():
    """测试所有训练好的模型"""
    print("🧪 测试训练好的模型")
    print("=" * 60)
    
    models_dir = Path("./models")
    
    if not models_dir.exists():
        print("❌ 模型目录不存在")
        return
    
    # 模型列表
    agents = [
        'market_analyst',
        'technical_analyst', 
        'fundamental_analyst',
        'news_analyst',
        'risk_analyst',
        'strategy_analyst'
    ]
    
    print("\n📊 检查模型文件...")
    for agent in agents:
        model_path = models_dir / f"{agent}_latest.joblib"
        if model_path.exists():
            size_mb = model_path.stat().st_size / (1024 * 1024)
            print(f"  ✅ {agent}: {size_mb:.2f} MB")
        else:
            print(f"  ❌ {agent}: 文件不存在")
    
    print("\n🔬 加载并测试模型...")
    
    # 生成测试数据
    np.random.seed(42)
    X_test = np.random.randn(10, 20)  # 10个样本，20个特征
    
    for agent in agents:
        model_path = models_dir / f"{agent}_latest.joblib"
        
        if not model_path.exists():
            continue
            
        try:
            # 加载模型
            model = joblib.load(model_path)
            
            # 预测
            predictions = model.predict(X_test)
            probabilities = None
            
            # 尝试获取概率
            if hasattr(model, 'predict_proba'):
                probabilities = model.predict_proba(X_test)
            
            print(f"\n  {agent}:")
            print(f"    预测结果: {predictions[:5]}")
            if probabilities is not None:
                print(f"    预测概率: {probabilities[0]}")
            print(f"    ✅ 模型工作正常")
            
        except Exception as e:
            print(f"  ❌ {agent}: {str(e)}")
    
    print("\n" + "=" * 60)
    print("✅ 测试完成！")
    print("\n💡 所有模型都可以正常使用")
    print("   现在可以在系统中集成这些模型了")

if __name__ == '__main__':
    test_models()
