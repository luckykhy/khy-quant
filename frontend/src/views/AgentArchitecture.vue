<template>
  <div class="agent-architecture-page">
    <div class="page-header">
      <h2>Agent 架构</h2>
      <p class="subtitle">多智能体量化分析系统架构概览</p>
    </div>

    <div class="architecture-content">
      <el-card class="arch-card">
        <template #header>
          <span>系统架构图</span>
        </template>
        <div class="arch-diagram">
          <div class="agent-layer">
            <div class="layer-title">数据层</div>
            <div class="agent-nodes">
              <div class="agent-node data">市场数据</div>
              <div class="agent-node data">基本面数据</div>
              <div class="agent-node data">新闻资讯</div>
            </div>
          </div>
          <div class="arrow-down">↓</div>
          <div class="agent-layer">
            <div class="layer-title">分析层</div>
            <div class="agent-nodes">
              <div class="agent-node analyst">技术分析 Agent</div>
              <div class="agent-node analyst">基本面 Agent</div>
              <div class="agent-node analyst">风险 Agent</div>
              <div class="agent-node analyst">策略 Agent</div>
            </div>
          </div>
          <div class="arrow-down">↓</div>
          <div class="agent-layer">
            <div class="layer-title">决策层</div>
            <div class="agent-nodes">
              <div class="agent-node decision">综合决策 Agent</div>
            </div>
          </div>
          <div class="arrow-down">↓</div>
          <div class="agent-layer">
            <div class="layer-title">执行层</div>
            <div class="agent-nodes">
              <div class="agent-node execution">交易执行</div>
              <div class="agent-node execution">风控管理</div>
            </div>
          </div>
        </div>
      </el-card>

      <el-row :gutter="16" style="margin-top: 16px;">
        <el-col :span="8" v-for="agent in agents" :key="agent.name">
          <el-card class="agent-info-card">
            <div class="agent-info">
              <div class="agent-icon" :style="{ background: agent.color }">
                {{ agent.icon }}
              </div>
              <div class="agent-detail">
                <div class="agent-name">{{ agent.name }}</div>
                <div class="agent-desc">{{ agent.desc }}</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script setup>
const agents = [
  { name: '技术分析 Agent', icon: '📈', color: '#409eff22', desc: '基于K线、均线、MACD等技术指标进行分析' },
  { name: '基本面 Agent', icon: '📊', color: '#67c23a22', desc: '分析财务数据、估值指标、行业对比' },
  { name: '新闻 Agent', icon: '📰', color: '#e6a23c22', desc: '解析市场新闻、公告、舆情信息' },
  { name: '风险 Agent', icon: '🛡️', color: '#f56c6c22', desc: '评估持仓风险、回撤控制、止损建议' },
  { name: '策略 Agent', icon: '🎯', color: '#90939922', desc: '生成交易策略信号、仓位建议' },
  { name: '综合决策 Agent', icon: '🤖', color: '#9b59b622', desc: '汇总各 Agent 输出，生成最终决策' },
]
</script>

<style scoped>
.agent-architecture-page {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0 0 4px;
  font-size: 22px;
}

.subtitle {
  color: #909399;
  margin: 0;
  font-size: 14px;
}

.arch-diagram {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 0;
  gap: 8px;
}

.agent-layer {
  width: 100%;
  text-align: center;
}

.layer-title {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}

.agent-nodes {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.agent-node {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
}

.agent-node.data {
  background: #ecf5ff;
  color: #409eff;
  border: 1px solid #b3d8ff;
}

.agent-node.analyst {
  background: #f0f9eb;
  color: #67c23a;
  border: 1px solid #c2e7b0;
}

.agent-node.decision {
  background: #fdf6ec;
  color: #e6a23c;
  border: 1px solid #f5dab1;
}

.agent-node.execution {
  background: #fef0f0;
  color: #f56c6c;
  border: 1px solid #fbc4c4;
}

.arrow-down {
  font-size: 20px;
  color: #c0c4cc;
}

.agent-info-card {
  margin-bottom: 0;
}

.agent-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.agent-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}

.agent-name {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 4px;
}

.agent-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}
</style>
