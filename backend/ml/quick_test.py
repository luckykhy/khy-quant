import pandas as pd 
import numpy as np 
from sklearn.ensemble import RandomForestClassifier 
from sklearn.model_selection import train_test_split 
from sklearn.metrics import accuracy_score 
import warnings 
warnings.filterwarnings('ignore') 
 
print("🤖 快速训练测试") 
print("=" * 60) 
 
print("\n1️⃣ 生成示例数据...") 
np.random.seed(42) 
X = np.random.randn(1000, 20) 
y = np.random.randint(0, 2, 1000) 
print(f"   数据形状: {X.shape}") 
 
print("\n2️⃣ 划分训练集和测试集...") 
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42) 
print(f"   训练集: {X_train.shape}") 
print(f"   测试集: {X_test.shape}") 
 
print("\n3️⃣ 训练随机森林模型...") 
print("   这可能需要1-2分钟...") 
model = RandomForestClassifier(n_estimators=50, max_depth=5, random_state=42, n_jobs=-1) 
model.fit(X_train, y_train) 
print("   ✅ 训练完成！") 
 
print("\n4️⃣ 评估模型...") 
y_pred = model.predict(X_test) 
accuracy = accuracy_score(y_test, y_pred) 
print(f"   准确率: {accuracy:.4f}") 
 
print("\n" + "=" * 60) 
print("🎉 测试成功！") 
print("\n💡 这证明你的环境可以训练机器学习模型！") 
print("   现在可以运行完整的训练脚本了。") 
