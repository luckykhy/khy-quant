const axios = require('axios');

/**
 * 免费LLM服务类 - 支持多个免费LLM平台
 * 替代阿里百炼，使用Google Gemini Pro、智谱AI等免费服务
 */
class FreeLLMService {
  constructor() {
    // 配置多个免费LLM提供商
    this.providers = {
      gemini: {
        name: 'Google Gemini Pro',
        apiKey: process.env.GEMINI_API_KEY,
        baseURL: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
        enabled: !!process.env.GEMINI_API_KEY
      },
      zhipu: {
        name: '智谱AI GLM-4',
        apiKey: process.env.ZHIPU_API_KEY,
        baseURL: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
        enabled: !!process.env.ZHIPU_API_KEY
      },
      openai: {
        name: 'OpenAI GPT-3.5',
        apiKey: process.env.OPENAI_API_KEY,
        baseURL: 'https://api.openai.com/v1/chat/completions',
        enabled: !!process.env.OPENAI_API_KEY
      }
    };

    // 优先级顺序（推荐程度）
    this.providerOrder = ['gemini', 'zhipu', 'openai'];
    
    console.log('🤖 免费LLM服务初始化完成');
    this.logAvailableProviders();
  }

  /**
   * 记录可用的提供商
   */
  logAvailableProviders() {
    const available = Object.entries(this.providers)
      .filter(([key, provider]) => provider.enabled)
      .map(([key, provider]) => provider.name);
    
    if (available.length > 0) {
      console.log('✅ 可用的免费LLM提供商:', available.join(', '));
    } else {
      console.log('⚠️ 未配置任何LLM提供商，将使用模拟数据');
    }
  }

  /**
   * 智能体分析主方法 - 兼容原有接口
   */
  async analyze(options) {
    const {
      prompt,
      agentId,
      stockCode,
      temperature = 0.7,
      maxTokens = 2000
    } = options;

    console.log(`🤖 开始免费LLM分析 - 智能体: ${agentId}, 股票: ${stockCode}`);
    
    // 尝试使用免费LLM服务
    const result = await this.generateResponse(prompt);
    
    if (result.success) {
      console.log(`✅ 免费LLM分析完成 - 智能体: ${agentId} (${result.provider})`);
      return result.content;
    } else {
      console.log(`⚠️ 免费LLM不可用，使用模拟数据 - 智能体: ${agentId}`);
      return this.getMockAnalysis(agentId, stockCode);
    }
  }

  /**
   * 生成响应 - 自动选择可用的提供商
   */
  async generateResponse(prompt) {
    // 尝试每个可用的提供商
    for (const providerKey of this.providerOrder) {
      const provider = this.providers[providerKey];
      
      if (!provider.enabled) {
        continue;
      }

      console.log(`🔄 尝试使用 ${provider.name}...`);
      
      let result;
      switch (providerKey) {
        case 'gemini':
          result = await this.callGemini(prompt);
          break;
        case 'zhipu':
          result = await this.callZhipu(prompt);
          break;
        case 'openai':
          result = await this.callOpenAI(prompt);
          break;
        default:
          continue;
      }

      if (result.success) {
        console.log(`✅ ${provider.name} 调用成功`);
        return result;
      } else {
        console.log(`❌ ${provider.name} 调用失败: ${result.error}`);
      }
    }

    // 所有提供商都失败
    return { success: false, error: '所有LLM提供商都不可用' };
  }

  /**
   * 调用Google Gemini Pro API
   */
  async callGemini(prompt) {
    const provider = this.providers.gemini;
    
    try {
      const response = await axios.post(
        `${provider.baseURL}?key=${provider.apiKey}`,
        {
          contents: [{
            parts: [{
              text: prompt
            }]
          }]
        },
        {
          headers: {
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      if (response.data.candidates && response.data.candidates[0]) {
        return {
          success: true,
          content: response.data.candidates[0].content.parts[0].text,
          provider: 'Google Gemini Pro'
        };
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 调用智谱AI GLM-4 API
   */
  async callZhipu(prompt) {
    const provider = this.providers.zhipu;
    
    try {
      const response = await axios.post(
        provider.baseURL,
        {
          model: 'glm-4',
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 1000
        },
        {
          headers: {
            'Authorization': `Bearer ${provider.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      if (response.data.choices && response.data.choices[0]) {
        return {
          success: true,
          content: response.data.choices[0].message.content,
          provider: '智谱AI GLM-4'
        };
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 调用OpenAI API
   */
  async callOpenAI(prompt) {
    const provider = this.providers.openai;
    
    try {
      const response = await axios.post(
        provider.baseURL,
        {
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 1000
        },
        {
          headers: {
            'Authorization': `Bearer ${provider.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      if (response.data.choices && response.data.choices[0]) {
        return {
          success: true,
          content: response.data.choices[0].message.content,
          provider: 'OpenAI GPT-3.5'
        };
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 获取模拟分析结果（保持与原有系统兼容）
   */
  getMockAnalysis(agentId, stockCode) {
    const mockAnalyses = {
      market: `📊 市场分析师对${stockCode}的技术分析：

**技术指标分析**
- 20日均线：当前价格位于均线上方，显示短期趋势向好
- RSI指标：数值为65，处于相对强势区间，但未达到超买
- MACD：金叉形成，动能指标转为积极

**趋势判断**
- 短期趋势：上升
- 中期趋势：震荡向上
- 支撑位：建议关注前期低点作为重要支撑

**操作建议**
建议在回调至支撑位附近时考虑分批建仓，设置合理止损。

*注：这是模拟分析结果，建议配置免费LLM API获得真实分析*`,

      fundamentals: `💼 基本面分析师对${stockCode}的财务分析：

**财务指标评估**
- 营收增长：近三年复合增长率稳定
- 盈利能力：毛利率保持在合理水平
- 负债情况：资产负债率控制良好
- 现金流：经营性现金流为正，财务状况健康

**估值分析**
- PE估值：相对行业平均水平合理
- PB估值：账面价值支撑较好
- 股息率：分红政策稳定

**投资价值**
从基本面角度看，该股票具有一定的投资价值，建议长期关注。

*注：这是模拟分析结果，建议配置免费LLM API获得真实分析*`,

      news: `📰 新闻分析师对${stockCode}的舆情分析：

**近期新闻概况**
- 正面新闻：公司业务拓展、合作协议等利好消息
- 中性新闻：行业政策变化、市场环境分析
- 负面新闻：暂无重大负面消息

**市场情绪**
- 投资者情绪：相对乐观
- 机构观点：多数机构维持中性至积极评级
- 媒体关注度：适中，无异常波动

**影响评估**
新闻面整体偏向积极，对股价形成一定支撑作用。

*注：这是模拟分析结果，建议配置免费LLM API获得真实分析*`,

      social: `💬 社交媒体分析师对${stockCode}的情绪分析：

**社交平台情绪**
- 微博讨论：投资者讨论活跃度中等，情绪偏向乐观
- 股吧热度：关注度稳定，理性讨论较多
- 专业论坛：分析师观点分化，但整体偏向谨慎乐观

**情绪指标**
- 看多比例：60%
- 看空比例：25%
- 观望比例：15%

**趋势预测**
社交情绪整体稳定，未出现极端情绪，有利于价格稳定。

*注：这是模拟分析结果，建议配置免费LLM API获得真实分析*`,

      risk: `⚖️ 风险分析师对${stockCode}的风险评估：

**风险等级：中等**

**主要风险因素**
1. 市场风险：整体市场波动可能影响个股表现
2. 行业风险：行业政策变化和竞争加剧
3. 公司风险：经营管理和财务风险需持续关注
4. 流动性风险：交易量变化可能影响买卖时机

**风险控制建议**
- 仓位控制：建议单只股票仓位不超过总资金的10%
- 止损设置：建议设置-8%的止损线
- 分散投资：配置不同行业和风格的股票

**风险监控**
建议持续关注公司公告、行业动态和市场变化。

*注：这是模拟分析结果，建议配置免费LLM API获得真实分析*`,

      strategy: `🎯 策略分析师对${stockCode}的投资策略：

**投资策略：稳健成长**

**建仓策略**
- 分批建仓：建议分3次建仓，每次间隔3-5个交易日
- 仓位配置：初始仓位5%，根据表现逐步加仓至10%
- 时机选择：等待技术面回调确认后介入

**持有策略**
- 持有期限：中长期持有（6-12个月）
- 加仓条件：基本面改善且技术面突破
- 减仓条件：估值过高或基本面恶化

**退出策略**
- 止盈目标：+20%分批减仓
- 止损设置：-8%坚决止损
- 时间止损：持有超过12个月重新评估

*注：这是模拟分析结果，建议配置免费LLM API获得真实分析*`
    };

    return mockAnalyses[agentId] || mockAnalyses.market;
  }

  /**
   * 测试API连接
   */
  async testConnection() {
    const availableProvider = this.getAvailableProvider();
    
    if (!availableProvider) {
      return {
        success: false,
        message: '未配置任何免费LLM API密钥',
        provider: '无',
        availableProviders: this.getProviderStatus()
      };
    }

    try {
      const testResult = await this.generateResponse('请简单回复"连接测试成功"');

      if (testResult.success) {
        return {
          success: true,
          message: '连接测试成功',
          provider: testResult.provider,
          response: testResult.content,
          availableProviders: this.getProviderStatus()
        };
      } else {
        return {
          success: false,
          message: `连接测试失败: ${testResult.error}`,
          provider: availableProvider.name,
          availableProviders: this.getProviderStatus()
        };
      }

    } catch (error) {
      return {
        success: false,
        message: `连接测试异常: ${error.message}`,
        provider: availableProvider.name,
        availableProviders: this.getProviderStatus()
      };
    }
  }

  /**
   * 获取第一个可用的提供商
   */
  getAvailableProvider() {
    for (const providerKey of this.providerOrder) {
      if (this.providers[providerKey].enabled) {
        return { key: providerKey, ...this.providers[providerKey] };
      }
    }
    return null;
  }

  /**
   * 获取所有提供商状态
   */
  getProviderStatus() {
    return Object.entries(this.providers).map(([key, provider]) => ({
      key,
      name: provider.name,
      enabled: provider.enabled,
      configured: !!provider.apiKey
    }));
  }

  /**
   * 获取服务状态
   */
  getStatus() {
    const availableProvider = this.getAvailableProvider();
    
    return {
      provider: availableProvider?.name || '模拟分析引擎',
      configured: !!availableProvider,
      availableProviders: this.getProviderStatus(),
      totalProviders: Object.keys(this.providers).length,
      enabledProviders: Object.values(this.providers).filter(p => p.enabled).length
    };
  }
}

module.exports = FreeLLMService;