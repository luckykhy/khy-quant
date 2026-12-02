<template>
  <div class="admin-dashboard">
    <div class="dashboard-header">
      <h1>管理员控制台</h1>
      <p>系统管理和用户活动监控</p>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-icon">
            <el-icon><User /></el-icon>
          </div>
          <div class="stat-info">
            <h3>{{ stats.totalUsers || 0 }}</h3>
            <p>总用户数</p>
          </div>
        </div>
      </el-card>

      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-icon">
            <el-icon><Connection /></el-icon>
          </div>
          <div class="stat-info">
            <h3>{{ stats.activeUsers || 0 }}</h3>
            <p>活跃用户</p>
          </div>
        </div>
      </el-card>

      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-icon">
            <el-icon><Document /></el-icon>
          </div>
          <div class="stat-info">
            <h3>{{ stats.totalLogs || 0 }}</h3>
            <p>日志记录</p>
          </div>
        </div>
      </el-card>

      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-icon">
            <el-icon><Warning /></el-icon>
          </div>
          <div class="stat-info">
            <h3>{{ stats.failedLogins || 0 }}</h3>
            <p>登录失败</p>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 用户日志管理 -->
    <el-card class="logs-section">
      <template #header>
        <div class="section-header">
          <h2>用户活动日志</h2>
          <div class="header-actions">
            <el-button @click="exportLogs" type="primary" size="small">
              <el-icon><Download /></el-icon>
              导出日志
            </el-button>
            <el-button @click="refreshLogs" size="small">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
        </div>
      </template>

      <!-- 筛选条件 -->
      <div class="filters">
        <el-row :gutter="16">
          <el-col :span="6">
            <el-select v-model="filters.action" placeholder="操作类型" clearable>
              <el-option label="登录" value="login" />
              <el-option label="退出" value="logout" />
              <el-option label="注册" value="register" />
            </el-select>
          </el-col>
          <el-col :span="6">
            <el-select v-model="filters.status" placeholder="状态" clearable>
              <el-option label="成功" value="success" />
              <el-option label="失败" value="failed" />
              <el-option label="警告" value="warning" />
            </el-select>
          </el-col>
          <el-col :span="6">
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              @change="handleDateChange"
            />
          </el-col>
          <el-col :span="6">
            <el-input
              v-model="filters.search"
              placeholder="搜索用户名或IP"
              @keyup.enter="loadLogs"
              clearable
            >
              <template #append>
                <el-button @click="loadLogs">
                  <el-icon><Search /></el-icon>
                </el-button>
              </template>
            </el-input>
          </el-col>
        </el-row>
      </div>

      <!-- 日志表格 -->
      <el-table 
        :data="logs" 
        v-loading="loading"
        stripe
        style="width: 100%"
        @sort-change="handleSortChange"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="action" label="操作" width="100">
          <template #default="{ row }">
            <el-tag :type="getActionTagType(row.action)">
              {{ getActionText(row.action) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="actionDescription" label="描述" min-width="200" />
        <el-table-column prop="ipAddress" label="IP地址" width="140" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="timestamp" label="时间" width="180" sortable="custom">
          <template #default="{ row }">
            {{ formatTime(row.timestamp) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button @click="viewLogDetails(row)" type="text" size="small">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.limit"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 日志详情对话框 -->
    <el-dialog v-model="detailDialog.visible" title="日志详情" width="600px">
      <div v-if="detailDialog.log" class="log-details">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="ID">{{ detailDialog.log.id }}</el-descriptions-item>
          <el-descriptions-item label="用户ID">{{ detailDialog.log.userId }}</el-descriptions-item>
          <el-descriptions-item label="用户名">{{ detailDialog.log.username }}</el-descriptions-item>
          <el-descriptions-item label="操作类型">{{ getActionText(detailDialog.log.action) }}</el-descriptions-item>
          <el-descriptions-item label="操作描述" :span="2">{{ detailDialog.log.actionDescription }}</el-descriptions-item>
          <el-descriptions-item label="IP地址">{{ detailDialog.log.ipAddress }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusTagType(detailDialog.log.status)">
              {{ getStatusText(detailDialog.log.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="时间" :span="2">{{ formatTime(detailDialog.log.timestamp) }}</el-descriptions-item>
          <el-descriptions-item label="用户代理" :span="2">
            <div class="user-agent">{{ detailDialog.log.userAgent }}</div>
          </el-descriptions-item>
        </el-descriptions>
        
        <div v-if="detailDialog.log.details" class="details-section">
          <h4>详细信息</h4>
          <pre class="details-json">{{ JSON.stringify(detailDialog.log.details, null, 2) }}</pre>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  User, 
  Connection, 
  Document, 
  Warning, 
  Download, 
  Refresh, 
  Search 
} from '@element-plus/icons-vue'
import { adminAPI } from '@/api/admin'

// 响应式数据
const loading = ref(false)
const stats = reactive({
  totalUsers: 0,
  activeUsers: 0,
  totalLogs: 0,
  failedLogins: 0
})

const logs = ref([])
const dateRange = ref([])
const filters = reactive({
  action: '',
  status: '',
  search: '',
  startDate: '',
  endDate: ''
})

const pagination = reactive({
  page: 1,
  limit: 20,
  total: 0
})

const detailDialog = reactive({
  visible: false,
  log: null
})

// 方法
const loadLogs = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      limit: pagination.limit,
      ...filters
    }
    
    const response = await adminAPI.getUserLogs(params)
    if (response.success) {
      logs.value = response.data.logs
      pagination.total = response.data.total
    }
  } catch (error) {
    ElMessage.error('加载日志失败: ' + error.message)
  } finally {
    loading.value = false
  }
}

const loadStats = async () => {
  try {
    const response = await adminAPI.getUserActivityStats()
    if (response.success) {
      const data = response.data
      stats.totalUsers = data.activeUsers.length
      stats.activeUsers = data.activeUsers.filter(u => {
        const lastActivity = new Date(u.lastActivity)
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
        return lastActivity > oneDayAgo
      }).length
      stats.totalLogs = data.actionStats.reduce((sum, item) => sum + item.count, 0)
      stats.failedLogins = data.actionStats.find(item => item.action === 'login_failed')?.count || 0
    }
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

const refreshLogs = () => {
  loadLogs()
  loadStats()
}

const exportLogs = async () => {
  try {
    const params = { ...filters }
    await adminAPI.exportUserLogs(params)
    ElMessage.success('日志导出成功')
  } catch (error) {
    ElMessage.error('导出失败: ' + error.message)
  }
}

const handleDateChange = (dates) => {
  if (dates && dates.length === 2) {
    filters.startDate = dates[0]
    filters.endDate = dates[1]
  } else {
    filters.startDate = ''
    filters.endDate = ''
  }
  loadLogs()
}

const handleSizeChange = (size) => {
  pagination.limit = size
  pagination.page = 1
  loadLogs()
}

const handleCurrentChange = (page) => {
  pagination.page = page
  loadLogs()
}

const handleSortChange = ({ prop, order }) => {
  // 实现排序逻辑
  loadLogs()
}

const viewLogDetails = (log) => {
  detailDialog.log = log
  detailDialog.visible = true
}

// 辅助方法
const getActionText = (action) => {
  const actionMap = {
    login: '登录',
    logout: '退出',
    register: '注册',
    password_change: '修改密码',
    profile_update: '更新资料'
  }
  return actionMap[action] || action
}

const getActionTagType = (action) => {
  const typeMap = {
    login: 'success',
    logout: 'info',
    register: 'primary',
    password_change: 'warning'
  }
  return typeMap[action] || 'default'
}

const getStatusText = (status) => {
  const statusMap = {
    success: '成功',
    failed: '失败',
    warning: '警告'
  }
  return statusMap[status] || status
}

const getStatusTagType = (status) => {
  const typeMap = {
    success: 'success',
    failed: 'danger',
    warning: 'warning'
  }
  return typeMap[status] || 'default'
}

const formatTime = (timestamp) => {
  return new Date(timestamp).toLocaleString('zh-CN')
}

// 生命周期
onMounted(() => {
  loadLogs()
  loadStats()
})
</script>

<style scoped>
.admin-dashboard {
  padding: 20px;
}

.dashboard-header {
  margin-bottom: 30px;
}

.dashboard-header h1 {
  margin: 0 0 8px 0;
  color: #303133;
  font-size: 28px;
}

.dashboard-header p {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  background: linear-gradient(135deg, #409eff, #67c23a);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 24px;
}

.stat-info h3 {
  margin: 0 0 4px 0;
  font-size: 24px;
  font-weight: 600;
  color: #303133;
}

.stat-info p {
  margin: 0;
  font-size: 14px;
  color: #909399;
}

.logs-section {
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-header h2 {
  margin: 0;
  color: #303133;
  font-size: 18px;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.filters {
  margin-bottom: 20px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.log-details {
  max-height: 500px;
  overflow-y: auto;
}

.user-agent {
  font-size: 12px;
  color: #666;
  word-break: break-all;
}

.details-section {
  margin-top: 20px;
}

.details-section h4 {
  margin: 0 0 10px 0;
  color: #303133;
}

.details-json {
  background: #f5f7fa;
  padding: 12px;
  border-radius: 4px;
  font-size: 12px;
  color: #606266;
  max-height: 200px;
  overflow-y: auto;
}
</style>