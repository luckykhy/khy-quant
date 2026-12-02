"""
模型预测脚本 - 用于生产环境的预测
"""

import sys
import io
import json
import joblib
import numpy as np
import pandas as pd
import os
from pathlib import Path

# 强制设置 stdout/stderr 为 UTF-8，防止中文乱码
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

# 立即输出启动日志
print("[PREDICT.PY] 脚本已启动！", file=sys.stderr, flush=True)

# 模型路径
MODELS_DIR = Path(__file__).parent / 'models'
print(f"[PREDICT.PY] 模型目录: {MODELS_DIR}", file=sys.stderr, flush=True)

# 智能体配置
AGENT_NAMES = {
    'market_analyst': '市场分析师',
    'technical_analyst': '技术分析师',
    'fundamental_analyst': '基本面分析师',
    'news_analyst': '新闻分析师',
    'risk_analyst': '风险分析师',
    'strategy_analyst': '策略分析师'
}


def load_model(agent_name):
    """加载模型 - 禁用缓存"""
    model_path = MODELS_DIR / f'{agent_name}_latest.joblib'
    
    if not model_path.exists():
        raise FileNotFoundError(f'模型文件不存在: {model_path}')
    
    # 调试日志
    import sys
    print(f"[DEBUG] 加载模型: {model_path}", file=sys.stderr)
    print(f"[DEBUG] 模型目录: {MODELS_DIR}", file=sys.stderr)
    print(f"[DEBUG] 当前脚本: {__file__}", file=sys.stderr)
    
    # 禁用mmap缓存，强制从磁盘重新加载
    model = joblib.load(model_path, mmap_mode=None)
    
    # 测试模型特征数
    import numpy as np
    try:
        test_18 = np.random.rand(1, 18)
        model.predict(test_18)
        print(f"[DEBUG] {agent_name} 接受18个特征 ✅", file=sys.stderr)
    except Exception as e:
        print(f"[DEBUG] {agent_name} 拒绝18个特征: {e}", file=sys.stderr)
    
    return model


def extract_features(stock_data):
    """
    从股票数据中提取特征 - 18个特征
    与 train_18_features.py 和 mlAgentService.js 完全一致
    """
    features = []
    
    # 价格特征 (5个)
    features.append(stock_data.get('price', 0))
    features.append(stock_data.get('open', 0))
    features.append(stock_data.get('high', 0))
    features.append(stock_data.get('low', 0))
    features.append(stock_data.get('close', 0))
    
    # 均线 (3个)
    features.append(stock_data.get('ma5', 0))
    features.append(stock_data.get('ma10', 0))
    features.append(stock_data.get('ma20', 0))
    
    # 技术指标 (2个)
    features.append(stock_data.get('macd', 0))
    features.append(stock_data.get('rsi', 0))
    
    # KDJ (3个)
    features.append(stock_data.get('kdj_k', 0))
    features.append(stock_data.get('kdj_d', 0))
    features.append(stock_data.get('kdj_j', 0))
    
    # 成交量 (2个)
    features.append(stock_data.get('volume', 0))
    features.append(stock_data.get('amount', 0))
    
    # 基本面 (3个)
    features.append(stock_data.get('pe_ratio', 0))
    features.append(stock_data.get('pb_ratio', 0))
    features.append(stock_data.get('roe', 0))
    
    # 总计: 18个特征
    return np.array(features).reshape(1, -1)


def predict(agent_name, stock_data):
    """
    使用模型进行预测
    
    Args:
        agent_name: 智能体名称
        stock_data: 股票数据字典
        
    Returns:
        预测结果字典
    """
    try:
        # 加载模型
        model = load_model(agent_name)
        
        # 提取特征
        X = extract_features(stock_data)
        
        # 预测
        prediction = model.predict(X)[0]
        
        # 如果模型支持概率预测
        if hasattr(model, 'predict_proba'):
            proba = model.predict_proba(X)[0]
            confidence = float(max(proba))
        else:
            confidence = 0.75  # 默认置信度
        
        # 生成分析文本
        analysis = generate_analysis(agent_name, prediction, confidence, stock_data)
        
        return {
            'success': True,
            'agent': agent_name,
            'agent_name': AGENT_NAMES.get(agent_name, agent_name),
            'prediction': int(prediction),
            'confidence': confidence,
            'analysis': analysis,
            'keyFindings': generate_key_findings(agent_name, prediction, stock_data)
        }
        
    except Exception as e:
        return {
            'success': False,
            'agent': agent_name,
            'error': str(e)
        }


def generate_analysis(agent_name, prediction, confidence, stock_data):
    """生成分析文本"""
    stock_code = stock_data.get('stock_code', '未知')
    price = stock_data.get('price', 0)
    
    if agent_name == 'market_analyst':
        if prediction == 1:
            return f"市场分析显示{stock_code}处于上升趋势，当前价格{price:.2f}元，技术面积极。"
        else:
            return f"市场分析显示{stock_code}处于下降趋势，当前价格{price:.2f}元，建议谨慎。"
    
    elif agent_name == 'technical_analyst':
        rsi = stock_data.get('rsi', 50)
        if prediction == 1:
            return f"技术指标显示买入信号，RSI={rsi:.1f}，MACD金叉，建议关注。"
        else:
            return f"技术指标显示卖出信号，RSI={rsi:.1f}，MACD死叉，建议规避。"
    
    elif agent_name == 'fundamental_analyst':
        if prediction == 1:
            return f"基本面分析显示{stock_code}估值合理，财务状况良好，具有投资价值。"
        else:
            return f"基本面分析显示{stock_code}估值偏高，财务指标一般，建议观望。"
    
    elif agent_name == 'news_analyst':
        if prediction == 1:
            return f"新闻情绪分析显示{stock_code}近期利好消息较多，市场情绪积极。"
        else:
            return f"新闻情绪分析显示{stock_code}近期负面消息较多，市场情绪谨慎。"
    
    elif agent_name == 'risk_analyst':
        if prediction == 0:
            return f"风险评估显示{stock_code}风险可控，波动率适中，适合稳健投资者。"
        else:
            return f"风险评估显示{stock_code}风险较高，波动率较大，建议控制仓位。"
    
    elif agent_name == 'strategy_analyst':
        if prediction == 1:
            return f"策略建议：{stock_code}可以考虑建仓或加仓，建议仓位20-30%。"
        else:
            return f"策略建议：{stock_code}建议减仓或观望，控制风险敞口。"
    
    return f"{AGENT_NAMES.get(agent_name, agent_name)}完成了专业分析"


def generate_key_findings(agent_name, prediction, stock_data):
    """生成关键发现"""
    findings = []
    
    if agent_name == 'market_analyst':
        findings.append(f"趋势方向: {'上升' if prediction == 1 else '下降'}")
        findings.append(f"当前价格: {stock_data.get('price', 0):.2f}元")
        findings.append(f"MA5: {stock_data.get('ma5', 0):.2f}")
    
    elif agent_name == 'technical_analyst':
        findings.append(f"RSI指标: {stock_data.get('rsi', 50):.1f}")
        findings.append(f"MACD: {stock_data.get('macd', 0):.4f}")
        findings.append(f"KDJ-K: {stock_data.get('kdj_k', 50):.1f}")
    
    elif agent_name == 'risk_analyst':
        findings.append(f"风险等级: {'低' if prediction == 0 else '高'}")
        findings.append(f"波动率: {'适中' if prediction == 0 else '较大'}")
        findings.append(f"建议仓位: {'30-50%' if prediction == 0 else '10-20%'}")
    
    else:
        findings.append(f"预测结果: {'积极' if prediction == 1 else '谨慎'}")
        findings.append(f"置信度: {stock_data.get('confidence', 0.75)*100:.0f}%")
        findings.append("基于机器学习模型分析")
    
    return findings


def predict_all(stock_data):
    """预测所有智能体"""
    results = {}
    
    for agent_name in AGENT_NAMES.keys():
        result = predict(agent_name, stock_data)
        results[agent_name] = result
    
    return results


if __name__ == '__main__':
    try:
        # 从标准输入读取数据
        input_data = sys.stdin.read()
        data = json.loads(input_data)
        
        agent_name = data.get('agent')
        stock_data = data.get('stock_data', {})
        
        if agent_name:
            # 预测单个智能体
            result = predict(agent_name, stock_data)
        else:
            # 预测所有智能体
            result = predict_all(stock_data)
        
        # 输出结果 - ensure_ascii=False 保留中文
        output = json.dumps(result, ensure_ascii=False)
        sys.stdout.write(output + '\n')
        sys.stdout.flush()
        
    except Exception as e:
        error_result = {
            'success': False,
            'error': str(e)
        }
        sys.stdout.write(json.dumps(error_result, ensure_ascii=False) + '\n')
        sys.stdout.flush()
        sys.exit(1)
