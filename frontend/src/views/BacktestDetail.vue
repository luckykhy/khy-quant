<template>
  <div class="backtest-detail">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="header-left">
        <el-button @click="goBack" size="small" type="primary" plain>
          <el-icon><ArrowLeft /></el-icon>
          返回列表
        </el-button>
        <div class="title-info">
          <h2>回测详情</h2>
          <span class="subtitle" v-if="backtestData">
            {{ backtestData.strategyName }} - {{ backtestData.symbol }}
          </span>
        </div>
      </div>
      <div class="header-right">
        <el-button @click="exportReport" size="small">
          <el-icon><Download /></el-icon>
          导出报告
        </el-button>
        <el-button @click="refreshDetail" size="small" type="primary">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-container">
      <el-skeleton :rows="8" animated />
    </div>

    <!-- 回测结果详情 -->
    <div v-else-if="backtestData" class="detail-content">
      <!-- 基本信息卡片 -->
      <div class="info-cards">
        <div class="info-card">
          <div class="card-header">
            <h3>基本信息</h3>
          </div>
          <div class="card-content">
            <div class="info-grid">
              <div class="info-item">
                <span class="label">策略名称:</span>
                <span class="value">{{ backtestData.strategyName }}</span>
              </div>
              <div class="info-item">
                <span class="label">策略类型:</span>
                <el-tag :type="getStrategyTypeColor(backtestData.strategyType)">
                  {{ getStrategyTypeLabel(backtestData.strategyType) }}
                </el-tag>
              </div>
              <div class="info-item">
                <span class="label">交易标的:</span>
                <span class="value symbol-code">{{ backtestData.symbol }}</span>
              </div>
              <div class="info-item">
                <span class="label">回测周期:</span>
                <span class="value">{{ backtestData.startDate }} 至 {{ backtestData.endDate }}</span>
              </div>
              <div class="info-item">
                <span class="label">回测时间:</span>
                <span class="value">{{ formatDateTime(backtestData.createdAt) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 收益指标卡片 -->
        <div class="info-card">
          <div class="card-header">
            <h3>收益指标</h3>
          </div>
          <div class="card-content">
            <div class="metrics-grid">
              <div class="metric-item">
                <div class="metric-label">初始资金</div>
                <div class="metric-value">{{ formatAmount(backtestData.initialCapital) }}</div>
              </div>
              <div class="metric-item">
                <div class="metric-label">期末资金</div>
                <div class="metric-value">{{ formatAmount(backtestData.finalCapital) }}</div>
              </div>
              <div class="metric-item">
                <div class="metric-label">总收益率</div>
                <div class="metric-value" :class="getProfitClass(backtestData.totalReturn)">
                  {{ formatPercent(backtestData.totalReturn) }}
                </div>
              </div>
              <div class="metric-item">
                <div class="metric-label">年化收益率</div>
                <div class="metric-value" :class="getProfitClass(backtestData.annualizedReturn)">
                  {{ formatPercent(backtestData.annualizedReturn) }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 风险指标卡片 -->
        <div class="info-card">
          <div class="card-header">
            <h3>风险指标</h3>
          </div>
          <div class="card-content">
            <div class="metrics-grid">
              <div class="metric-item">
                <div class="metric-label">最大回撤</div>
                <div class="metric-value drawdown-text">{{ formatPercent(backtestData.maxDrawdown) }}</div>
              </div>
              <div class="metric-item">
                <div class="metric-label">夏普比率</div>
                <div class="metric-value" :class="getSharpeClass(backtestData.sharpeRatio)">
                  {{ backtestData.sharpeRatio?.toFixed(2) || '-' }}
                </div>
              </div>
              <div class="metric-item">
                <div class="metric-label">胜率</div>
                <div class="metric-value win-rate">{{ formatPercent(backtestData.winRate) }}</div>
              </div>
              <div class="metric-item">
                <div class="metric-label">交易次数</div>
                <div class="metric-value">{{ backtestData.totalTrades }}次</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 详细数据表格 -->
      <div class="detail-tables">
        <!-- 交易记录表格 -->
        <div class="table-card">
          <div class="card-header">
            <h3>交易记录</h3>
            <span class="record-count">共 {{ backtestData.trades?.length || 0 }} 笔交易</span>
          </div>
          <div class="card-content">
            <el-table 
              :data="backtestData.trades || []" 
              stripe 
              size="small"
              max-height="400"
            >
              <el-table-column prop="id" label="序号" width="60" align="center" />
              <el-table-column prop="date" label="日期" width="120" align="center" />
              <el-table-column prop="type" label="方向" width="80" align="center">
                <template #default="{ row }">
                  <el-tag :type="row.type === 'buy' ? 'success' : 'danger'" size="small">
                    {{ row.type === 'buy' ? '买入' : '卖出' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="price" label="价格" width="100" align="right">
                <template #default="{ row }">
                  {{ row.price?.toFixed(2) }}
                </template>
              </el-table-column>
              <el-table-column prop="quantity" label="数量" width="100" align="right" />
              <el-table-column prop="return" label="收益率" width="100" align="right">
                <template #default="{ row }">
                  <span :class="getProfitClass(row.return)">
                    {{ formatPercent(row.return) }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="cumulativeReturn" label="累计收益率" width="120" align="right">
                <template #default="{ row }">
                  <span :class="getProfitClass(row.cumulativeReturn)">
                    {{ formatPercent(row.cumulativeReturn) }}
                  </span>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>

        <!-- 月度收益表格 -->
        <div class="table-card" v-if="backtestData.monthlyReturns">
          <div class="card-header">
            <h3>月度收益</h3>
          </div>
          <div class="card-content">
            <el-table 
              :data="backtestData.monthlyReturns" 
              stripe 
              size="small"
              max-height="300"
            >
              <el-table-column prop="month" label="月份" width="120" align="center" />
              <el-table-column prop="return" label="月收益率" align="right">
                <template #default="{ row }">
                  <span :class="getProfitClass(row.return)">
                    {{ formatPercent(row.return) }}
                  </span>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </div>

      <!-- 回测参数 -->
      <div class="params-card" v-if="backtestData.backtestParams">
        <div class="card-header">
          <h3>回测参数</h3>
        </div>
        <div class="card-content">
          <div class="params-grid">
            <div class="param-item">
              <span class="param-label">初始资金:</span>
              <span class="param-value">{{ formatAmount(backtestData.backtestParams.initialCapital) }}</span>
            </div>
            <div class="param-item" v-if="backtestData.backtestParams.fees">
              <span class="param-label">买入手续费:</span>
              <span class="param-value">{{ (backtestData.backtestParams.fees.buyFeeRate * 100).toFixed(4) }}%</span>
            </div>
            <div class="param-item" v-if="backtestData.backtestParams.fees">
              <span class="param-label">卖出手续费:</span>
              <span class="param-value">{{ (backtestData.backtestParams.fees.sellFeeRate * 100).toFixed(4) }}%</span>
            </div>
            <div class="param-item" v-if="backtestData.backtestParams.fees">
              <span class="param-label">印花税:</span>
              <span class="param-value">{{ (backtestData.backtestParams.fees.stampTaxRate * 100).toFixed(4) }}%</span>
            </div>
            <div class="param-item">
              <span class="param-label">滑点:</span>
              <span class="param-value">{{ (backtestData.backtestParams.slippage * 100).toFixed(4) }}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 数据不存在 -->
    <div v-else class="no-data">
      <el-empty description="回测数据不存在或已被删除">
        <el-button type="primary" @click="goBack">返回列表</el-button>
      </el-empty>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Download, Refresh } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

// 响应式数据
const loading = ref(true)
const backtestData = ref(null)

// 生命周期
onMounted(() => {
  loadBacktestDetail()
})

// 方法
function loadBacktestDetail() {
  loading.value = true
  
  try {
    const backtestId = route.params.id
    console.log('🔍 加载回测详情，ID:', backtestId)
    
    // 🔥 验证ID格式
    if (!backtestId || backtestId === 'undefined' || backtestId === 'null') {
      console.error('❌ 无效的回测ID:', backtestId)
      ElMessage.error('无效的回测ID')
      return
    }
    
    // 从本地存储读取回测结果
    const storedResults = localStorage.getItem('backtestResults')
    if (storedResults) {
      const allResults = JSON.parse(storedResults)
      console.log('📊 本地存储中的回测结果数量:', allResults.length)
      
      // 🔥 支持多种ID匹配方式 - 字符串和数字
      const result = allResults.find(item => {
        // 严格匹配
        if (item.id === backtestId) return true
        // 字符串匹配
        if (String(item.id) === String(backtestId)) return true
        // 数字匹配
        if (Number(item.id) === Number(backtestId)) return true
        return false
      })
      
      if (result) {
        backtestData.value = result
        console.log('✅ 回测详情加载成功:', {
          id: result.id,
          strategyName: result.strategyName,
          symbol: result.symbol,
          createdAt: result.createdAt
        })
      } else {
        console.warn('⚠️ 未找到指定的回测结果:', backtestId)
        console.log('📋 可用的回测结果ID列表:', allResults.map(r => ({ id: r.id, name: r.strategyName })))
        ElMessage.warning('未找到指定的回测结果')
      }
    } else {
      console.warn('⚠️ 本地存储中没有回测结果')
      ElMessage.warning('没有找到回测数据')
    }
  } catch (error) {
    console.error('❌ 加载回测详情失败:', error)
    ElMessage.error('加载回测详情失败')
  } finally {
    loading.value = false
  }
}

function goBack() {
  router.back()
}

function refreshDetail() {
  loadBacktestDetail()
}

function exportReport() {
  if (!backtestData.value) {
    ElMessage.warning('没有可导出的数据')
    return
  }
  
  // 生成报告内容
  const reportContent = generateReportContent()
  
  // 创建下载链接
  const blob = new Blob([reportContent], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `回测报告_${backtestData.value.strategyName}_${backtestData.value.symbol}_${new Date().toISOString().split('T')[0]}.txt`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  
  ElMessage.success('报告导出成功')
}

function generateReportContent() {
  const data = backtestData.value
  return `
回测报告
========

基本信息
--------
策略名称: ${data.strategyName}
策略类型: ${getStrategyTypeLabel(data.strategyType)}
交易标的: ${data.symbol}
回测周期: ${data.startDate} 至 ${data.endDate}
回测时间: ${formatDateTime(data.createdAt)}

收益指标
--------
初始资金: ${formatAmount(data.initialCapital)}
期末资金: ${formatAmount(data.finalCapital)}
总收益率: ${formatPercent(data.totalReturn)}
年化收益率: ${formatPercent(data.annualizedReturn)}

风险指标
--------
最大回撤: ${formatPercent(data.maxDrawdown)}
夏普比率: ${data.sharpeRatio?.toFixed(2) || '-'}
胜率: ${formatPercent(data.winRate)}
交易次数: ${data.totalTrades}次

交易记录
--------
${data.trades?.map(trade => 
  `${trade.date} ${trade.type === 'buy' ? '买入' : '卖出'} ${trade.price?.toFixed(2)} ${trade.quantity} ${formatPercent(trade.return)}`
).join('\n') || '无交易记录'}

生成时间: ${new Date().toLocaleString('zh-CN')}
  `.trim()
}

// 工具方法
function getStrategyTypeColor(type) {
  const colorMap = {
    'trend': 'primary',
    'momentum': 'warning',
    'mean_reversion': 'success',
    'arbitrage': 'info',
    'market_making': 'danger'
  }
  return colorMap[type] || 'info'
}

function getStrategyTypeLabel(type) {
  const labelMap = {
    'trend': '趋势策略',
    'momentum': '动量策略',
    'mean_reversion': '均值回归',
    'arbitrage': '套利策略',
    'market_making': '做市策略'
  }
  return labelMap[type] || type
}

function getProfitClass(value) {
  if (value > 0) return 'profit-positive'
  if (value < 0) return 'profit-negative'
  return 'profit-neutral'
}

function getSharpeClass(value) {
  if (value > 1) return 'sharpe-excellent'
  if (value > 0.5) return 'sharpe-good'
  if (value > 0) return 'sharpe-fair'
  return 'sharpe-poor'
}

function formatPercent(value) {
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
}

function formatAmount(value) {
  if (value >= 10000) {
    return `${(value / 10000).toFixed(1)}万`
  }
  return value.toLocaleString('zh-CN')
}

function formatDateTime(dateStr) {
  return new Date(dateStr).toLocaleString('zh-CN')
}
</script>

<style scoped>
.backtest-detail {
  padding: 20px;
  background: #f5f7fa;
  min-height: 100vh;
}

/* 页面标题 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 20px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 15px;
}

.title-info h2 {
  margin: 0 0 5px 0;
  color: #303133;
  font-size: 24px;
  font-weight: 600;
}

.subtitle {
  color: #909399;
  font-size: 14px;
}

.header-right {
  display: flex;
  gap: 10px;
}

/* 加载状态 */
.loading-container {
  background: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

/* 详情内容 */
.detail-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* 信息卡片 */
.info-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
}

.info-card, .table-card, .params-card {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  overflow: hidden;
}

.card-header {
  padding: 15px 20px;
  background: #f8f9fa;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h3 {
  margin: 0;
  color: #303133;
  font-size: 16px;
  font-weight: 600;
}

.record-count {
  color: #909399;
  font-size: 12px;
}

.card-content {
  padding: 20px;
}

/* 信息网格 */
.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 15px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.info-item .label {
  color: #909399;
  font-size: 12px;
}

.info-item .value {
  color: #303133;
  font-weight: 500;
}

/* 指标网格 */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 20px;
}

.metric-item {
  text-align: center;
  padding: 15px;
  background: #f8f9fa;
  border-radius: var(--radius-sm);
}

.metric-label {
  color: #909399;
  font-size: 12px;
  margin-bottom: 8px;
}

.metric-value {
  font-size: 18px;
  font-weight: 600;
  font-family: 'Consolas', 'Monaco', monospace;
}

/* 详细表格 */
.detail-tables {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 20px;
}

@media (max-width: 1200px) {
  .detail-tables {
    grid-template-columns: 1fr;
  }
}

/* 参数网格 */
.params-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 15px;
}

.param-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background: #f8f9fa;
  border-radius: 4px;
}

.param-label {
  color: #606266;
  font-size: 13px;
}

.param-value {
  color: #303133;
  font-weight: 500;
  font-family: 'Consolas', 'Monaco', monospace;
}

/* 样式类 */
.symbol-code {
  font-family: 'Consolas', 'Monaco', monospace;
  font-weight: 600;
  color: #409eff;
  background: #f0f9ff;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
}

.profit-positive {
  color: #f56565;
  font-weight: 600;
}

.profit-negative {
  color: #48bb78;
  font-weight: 600;
}

.profit-neutral {
  color: #909399;
}

.drawdown-text {
  color: #48bb78;
  font-weight: 500;
}

.win-rate {
  color: #409eff;
  font-weight: 500;
}

.sharpe-excellent {
  color: #f56565;
  font-weight: 600;
}

.sharpe-good {
  color: #ed8936;
  font-weight: 500;
}

.sharpe-fair {
  color: #38b2ac;
}

.sharpe-poor {
  color: #48bb78;
}

/* 无数据状态 */
.no-data {
  background: white;
  padding: 60px 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  text-align: center;
}
</style>