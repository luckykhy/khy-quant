/**
 * 免费LLM服务 - 支持多个免费LLM平台
 * 支持: Google Gemini Pro, 智谱AI GLM-4, OpenAI, Hugging Face
 */

const axios = require('axios');

class FreeLLMService {
  constructor() {
    // 配置多个LLM提供商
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
      },
      huggingface: {
        name: 'Hugging Face',
        apiKey: process.env.HUGGINGFACE_API_KEY,
        baseURL: 'https://api-inference.huggingface.co/models/microsoft/DialoGPT-large',
        enabled: !!process.env.HUGGINGFACE_API_KEY
      }
    };

    // 默认使用的提供商顺序（按推荐程度排序）
    this.providerOrder = ['gemini', 'zhipu', 'openai', 'huggingface'];
    
    console.log('🤖 FreeLLMService 初始化完成');
    this.logAvailableProviders();
  }

  /**
   * 记录可用的LLM提供商
   */
  logAvailableProviders() {
    const available = Object.entries(this.providers)
      .filter(([key, provider]) => provider.enabled)
      .map(([key, provider]) => provider.name);
    
    if (available.length > 0) {
      console.log('✅ 可用的LLM提供商:', available.join(', '));
    } else {
      console.log('⚠️ 未配置任何LLM提供商，将使用模拟数据');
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
      console.error('Gemini API调用失败:', error.message);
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
      console.error('智谱AI API调用失败:', error.message);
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
      console.error('OpenAI API调用失败:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * 调用Hugging Face API
   */
  async callHuggingFace(prompt) {
    const provider = this.providers.huggingface;
    
    try {
      const response = await axios.post(
        provider.baseURL,
        {
          inputs: prompt,
          parameters: {
            max_length: 500,
            temperature: 0.7
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${provider.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      if (response.data && response.data[0] && response.data[0].generated_text) {
        return {
          success: true,
          content: response.data[0].generated_text,
          provider: 'Hugging Face'
        };
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      console.error('Hugging Face API调用失败:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * 智能调用 - 自动选择可用的提供商
   */
  async generateResponse(prompt) {
    console.log('🤖 开始LLM分析...');
    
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
        case 'huggingface':
          result = await this.callHuggingFace(prompt);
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

    // 所有提供商都失败，返回模拟数据
    console.log('⚠️ 所有LLM提供商都不可用，使用模拟分析');
    return this.generateMockResponse(prompt);
  }

  /**
   * 生成模拟响应
   */
  generateMockResponse(prompt) {
    const mockResponses = [
      `基于当前市场分析，该股票呈现以下特征：

📊 技术分析：
- 当前价格处于相对合理区间
- 成交量表现平稳，市场关注度适中
- 短期趋势需要进一步观察

💰 基本面分析：
- 公司基本面相对稳健
- 行业发展前景良好
- 建议关注相关政策影响

⚠️ 风险提示：
- 市场波动风险
- 行业政策风险
- 个股特定风险

💡 投资建议：
- 建议适度关注，谨慎投资
- 注意控制仓位和风险
- 持续跟踪市场变化

*注：以上分析仅供参考，投资有风险，入市需谨慎*`,

      `综合多维度分析结果：

🔍 市场情绪分析：
- 当前市场情绪相对理性
- 投资者关注度处于正常水平
- 短期波动属于正常范围

📈 趋势分析：
- 中长期趋势需要持续观察
- 关键支撑位和阻力位明确
- 建议关注突破信号

🏢 公司分析：
- 财务状况相对健康
- 业务发展符合预期
- 管理层执行力较强

⭐ 综合评级：中性偏乐观
📊 风险等级：中等
💎 投资价值：具有一定投资价值

*本分析基于公开信息，仅供参考*`
    ];

    return {
      success: true,
      content: mockResponses[Math.floor(Math.random() * mockResponses.length)],
      provider: '模拟分析引擎'
    };
  }

  /**
   * 股票分析专用方法
   */
  async analyzeStock(symbol, analysisType = 'comprehensive') {
    const prompts = {
      comprehensive: `请对股票代码 ${symbol} 进行综合分析，包括：
1. 技术面分析（价格趋势、成交量、技术指标）
2. 基本面分析（公司财务、行业地位、发展前景）
3. 市场情绪分析（投资者关注度、资金流向）
4. 风险评估（主要风险因素、风险等级）
5. 投资建议（操作建议、目标价位、持仓建议）

请用中文回答，格式清晰，重点突出。`,

      technical: `请对股票 ${symbol} 进行技术分析，重点关注：
1. 价格走势和趋势判断
2. 关键支撑位和阻力位
3. 成交量分析
4. 主要技术指标信号
5. 短期操作建议`,

      fundamental: `请对股票 ${symbol} 进行基本面分析，包括：
1. 公司基本情况和主营业务
2. 财务状况分析
3. 行业地位和竞争优势
4. 发展前景和增长潜力
5. 投资价值评估`
    };

    const prompt = prompts[analysisType] || prompts.comprehensive;
    return await this.generateResponse(prompt);
  }

  /**
   * 获取服务状态
   */
  getServiceStatus() {
    const availableProviders = Object.entries(this.providers)
      .filter(([key, provider]) => provider.enabled)
      .map(([key, provider]) => ({
        key,
        name: provider.name,
        status: 'available'
      }));

    return {
      totalProviders: Object.keys(this.providers).length,
      availableProviders: availableProviders.length,
      providers: availableProviders,
      defaultProvider: this.getAvailableProvider()?.name || '模拟分析引擎'
    };
  }
}

module.exports = new FreeLLMService();