<template>
  <div class="agent-arch-page">
    <h2>Multi-Agent ML Architecture</h2>
    <p class="subtitle">Vue + Agent-based Quantitative Trading System — 6 Specialized ML Models</p>

    <!-- Architecture Diagram (CSS-only) -->
    <div class="arch-diagram">
      <div class="arch-row">
        <div class="arch-box user-box">User / Frontend (Vue3 + ElementPlus)</div>
      </div>
      <div class="arch-arrow">&#8595;</div>
      <div class="arch-row">
        <div class="arch-box api-box">API Gateway (Express + JWT Auth)</div>
      </div>
      <div class="arch-arrow">&#8595;</div>
      <div class="arch-row">
        <div class="arch-box orchestrator-box">Agent Orchestrator (mlAgentService.js)</div>
      </div>
      <div class="arch-arrow-fan">
        <span>&#8601;</span><span>&#8595;</span><span>&#8600;</span>
      </div>
      <div class="arch-row agents-row">
        <div v-for="agent in agents" :key="agent.id" class="arch-box agent-box" :class="agent.color">
          <div class="agent-icon">{{ agent.icon }}</div>
          <div class="agent-name">{{ agent.name }}</div>
          <div class="agent-model">{{ agent.model }}</div>
          <div class="agent-desc">{{ agent.desc }}</div>
        </div>
      </div>
      <div class="arch-arrow">&#8595;</div>
      <div class="arch-row">
        <div class="arch-box ensemble-box">Weighted Ensemble &amp; Platt Scaling</div>
      </div>
      <div class="arch-arrow">&#8595;</div>
      <div class="arch-row">
        <div class="arch-box result-box">Final Recommendation (Buy / Hold / Sell) + Confidence Score</div>
      </div>
    </div>

    <!-- Feature Table -->
    <h3>18-Feature Input Vector</h3>
    <el-table :data="features" stripe border size="small" style="margin-top:12px">
      <el-table-column prop="group" label="Group" width="120" />
      <el-table-column prop="name" label="Feature" width="140" />
      <el-table-column prop="description" label="Description" />
    </el-table>

    <!-- Data Pipeline -->
    <h3 style="margin-top:24px">Data Pipeline</h3>
    <div class="pipeline">
      <div class="pipe-step">akshare (Python)</div>
      <div class="pipe-arrow">&rarr;</div>
      <div class="pipe-step">PostgreSQL</div>
      <div class="pipe-arrow">&rarr;</div>
      <div class="pipe-step">Redis / Memory Cache</div>
      <div class="pipe-arrow">&rarr;</div>
      <div class="pipe-step">Feature Engineering</div>
      <div class="pipe-arrow">&rarr;</div>
      <div class="pipe-step">ML Prediction</div>
    </div>
  </div>
</template>

<script setup>
const agents = [
  { id: 'market', name: 'Market Analyst', model: 'Random Forest', icon: '📊', desc: 'Trend judgment & feature importance', color: 'c-blue' },
  { id: 'technical', name: 'Technical Analyst', model: 'LSTM', icon: '📈', desc: 'Time-series price forecasting', color: 'c-green' },
  { id: 'fundamental', name: 'Fundamental Analyst', model: 'XGBoost', icon: '💼', desc: 'Multi-factor & valuation', color: 'c-orange' },
  { id: 'news', name: 'News Analyst', model: 'LightGBM', icon: '📰', desc: 'Sentiment & real-time news', color: 'c-purple' },
  { id: 'risk', name: 'Risk Analyst', model: 'SVM', icon: '🛡️', desc: 'Classification & risk scoring', color: 'c-red' },
  { id: 'strategy', name: 'Strategy Analyst', model: 'Neural Network', icon: '🧠', desc: 'Complex pattern recognition', color: 'c-teal' }
]

const features = [
  { group: 'Price', name: 'price', description: 'Latest traded price' },
  { group: 'Price', name: 'open', description: 'Opening price' },
  { group: 'Price', name: 'high', description: 'Highest price' },
  { group: 'Price', name: 'low', description: 'Lowest price' },
  { group: 'Price', name: 'close', description: 'Closing price' },
  { group: 'Moving Avg', name: 'ma5', description: '5-day simple moving average' },
  { group: 'Moving Avg', name: 'ma10', description: '10-day simple moving average' },
  { group: 'Moving Avg', name: 'ma20', description: '20-day simple moving average' },
  { group: 'Technical', name: 'macd', description: 'MACD indicator value' },
  { group: 'Technical', name: 'rsi', description: 'Relative Strength Index (14-period)' },
  { group: 'KDJ', name: 'kdj_k', description: 'KDJ K-line value' },
  { group: 'KDJ', name: 'kdj_d', description: 'KDJ D-line value' },
  { group: 'KDJ', name: 'kdj_j', description: 'KDJ J-line value' },
  { group: 'Volume', name: 'volume', description: 'Trading volume (shares)' },
  { group: 'Volume', name: 'amount', description: 'Trading amount (currency)' },
  { group: 'Fundamental', name: 'pe_ratio', description: 'Price-to-Earnings ratio' },
  { group: 'Fundamental', name: 'pb_ratio', description: 'Price-to-Book ratio' },
  { group: 'Fundamental', name: 'roe', description: 'Return on Equity' }
]
</script>

<style scoped>
.agent-arch-page { padding: var(--content-padding); width: 100%; }
h2 { margin-bottom: 4px; }
.subtitle { color: #888; margin-bottom: 24px; }
h3 { font-size: 16px; margin-top: 20px; }

.arch-diagram { text-align: center; margin: 20px 0; }
.arch-row { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; }
.arch-box { padding: 12px 20px; border-radius: 8px; font-size: 14px; font-weight: 500; }
.user-box { background: #e3f2fd; color: #1565c0; }
.api-box { background: #fff3e0; color: #e65100; }
.orchestrator-box { background: #f3e5f5; color: #6a1b9a; }
.ensemble-box { background: #e8f5e9; color: #2e7d32; }
.result-box { background: #fce4ec; color: #c62828; font-weight: 700; }

.arch-arrow { font-size: 24px; color: #999; margin: 4px 0; text-align: center; }
.arch-arrow-fan { display: flex; justify-content: center; gap: 40px; font-size: 20px; color: #999; margin: 4px 0; }

.agents-row { gap: 8px; }
.agent-box { width: 160px; text-align: center; border: 1px solid #ddd; }
.agent-icon { font-size: 24px; }
.agent-name { font-weight: 600; font-size: 13px; margin: 4px 0 2px; }
.agent-model { font-size: 11px; color: #666; }
.agent-desc { font-size: 11px; color: #999; margin-top: 4px; }

.c-blue { background: #e3f2fd; } .c-green { background: #e8f5e9; }
.c-orange { background: #fff3e0; } .c-purple { background: #f3e5f5; }
.c-red { background: #fce4ec; } .c-teal { background: #e0f7fa; }

.pipeline { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 16px 0; flex-wrap: wrap; }
.pipe-step { padding: 8px 16px; background: #f0f0f0; border-radius: 6px; font-size: 13px; font-weight: 500; }
.pipe-arrow { font-size: 18px; color: #999; }
</style>
