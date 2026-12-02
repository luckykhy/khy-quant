<template>
  <div class="feedback-page">
    <div class="page-header">
      <h1>用户反馈</h1>
      <p>我们重视您的意见和建议</p>
    </div>

    <div class="feedback-content">
      <div class="feedback-form-section">
        <el-card class="feedback-card">
          <template #header>
            <div class="card-header">
              <span>提交反馈</span>
            </div>
          </template>
          
          <el-form :model="feedbackForm" :rules="rules" ref="feedbackFormRef" label-width="100px">
            <el-form-item label="反馈类型" prop="type">
              <el-select v-model="feedbackForm.type" placeholder="请选择反馈类型">
                <el-option label="功能建议" value="suggestion" />
                <el-option label="问题反馈" value="bug" />
                <el-option label="使用咨询" value="question" />
                <el-option label="其他" value="other" />
              </el-select>
            </el-form-item>

            <el-form-item label="标题" prop="title">
              <el-input v-model="feedbackForm.title" placeholder="请输入反馈标题" />
            </el-form-item>

            <el-form-item label="详细描述" prop="content">
              <el-input 
                v-model="feedbackForm.content" 
                type="textarea" 
                :rows="6"
                placeholder="请详细描述您的问题或建议..."
              />
            </el-form-item>

            <el-form-item label="联系方式" prop="contact">
              <el-input v-model="feedbackForm.contact" placeholder="邮箱或电话（可选）" />
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="submitFeedback" :loading="submitting">
                提交反馈
              </el-button>
              <el-button @click="resetForm">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </div>

      <div class="feedback-history-section">
        <el-card class="history-card">
          <template #header>
            <div class="card-header">
              <span>我的反馈记录</span>
              <el-button size="small" @click="loadFeedbackHistory">刷新</el-button>
            </div>
          </template>

          <div class="feedback-list">
            <div v-if="feedbackHistory.length === 0" class="empty-state">
              <div class="empty-state-custom">
                <img src="/empty-state.jpg" alt="暂无数据" class="empty-image" />
                <p class="empty-text">暂无反馈记录</p>
              </div>
            </div>
            
            <div v-else>
              <div 
                v-for="feedback in feedbackHistory" 
                :key="feedback.id"
                class="feedback-item"
              >
                <div class="feedback-header">
                  <span class="feedback-title">{{ feedback.title }}</span>
                  <el-tag :type="getStatusType(feedback.status)">
                    {{ getStatusText(feedback.status) }}
                  </el-tag>
                </div>
                <div class="feedback-meta">
                  <span class="feedback-type">{{ getTypeText(feedback.type) }}</span>
                  <span class="feedback-date">{{ formatDate(feedback.createdAt) }}</span>
                </div>
                <div class="feedback-content-preview">
                  {{ feedback.content.substring(0, 100) }}{{ feedback.content.length > 100 ? '...' : '' }}
                </div>
                <div v-if="feedback.adminReply" class="feedback-reply">
                  <div class="reply-header">
                    <span>管理员回复</span>
                    <span class="reply-time" v-if="feedback.repliedAt">{{ formatDate(feedback.repliedAt) }}</span>
                  </div>
                  <div class="reply-content">{{ feedback.adminReply }}</div>
                  <div class="reply-admin" v-if="feedback.admin">
                    <span>回复人：{{ feedback.admin.username }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

// 响应式数据
const feedbackFormRef = ref()
const submitting = ref(false)
const feedbackHistory = ref([])

const feedbackForm = reactive({
  type: '',
  title: '',
  content: '',
  contact: ''
})

// 表单验证规则
const rules = {
  type: [
    { required: true, message: '请选择反馈类型', trigger: 'change' }
  ],
  title: [
    { required: true, message: '请输入反馈标题', trigger: 'blur' },
    { min: 5, max: 100, message: '标题长度在 5 到 100 个字符', trigger: 'blur' }
  ],
  content: [
    { required: true, message: '请输入详细描述', trigger: 'blur' },
    { min: 10, max: 1000, message: '描述长度在 10 到 1000 个字符', trigger: 'blur' }
  ]
}

// 方法
const getTypeText = (type) => {
  const typeMap = {
    suggestion: '功能建议',
    bug: '问题反馈',
    question: '使用咨询',
    other: '其他'
  }
  return typeMap[type] || type
}

const getStatusText = (status) => {
  const statusMap = {
    pending: '待处理',
    processing: '处理中',
    resolved: '已解决',
    closed: '已关闭'
  }
  return statusMap[status] || status
}

const getStatusType = (status) => {
  const typeMap = {
    pending: 'warning',
    processing: 'primary',
    resolved: 'success',
    closed: 'info'
  }
  return typeMap[status] || 'info'
}

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleString('zh-CN')
}

// 提交反馈
const submitFeedback = async () => {
  if (!feedbackFormRef.value) return
  
  try {
    await feedbackFormRef.value.validate()
    
    submitting.value = true
    
    const token = localStorage.getItem('token')
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {}
    
    const response = await axios.post('/api/feedback', feedbackForm, { headers })
    
    if (response.data.success) {
      ElMessage.success('反馈提交成功，感谢您的建议！')
      resetForm()
      loadFeedbackHistory()
    } else {
      ElMessage.error(response.data.message || '提交失败')
    }
  } catch (error) {
    console.error('提交反馈失败:', error)
    if (error.response?.status === 401) {
      ElMessage.warning('模拟模式：反馈已记录')
      // 模拟成功
      const mockFeedback = {
        id: Date.now(),
        ...feedbackForm,
        status: 'pending',
        createdAt: new Date().toISOString()
      }
      feedbackHistory.value.unshift(mockFeedback)
      resetForm()
    } else {
      ElMessage.error('提交失败，请稍后重试')
    }
  } finally {
    submitting.value = false
  }
}

// 重置表单
const resetForm = () => {
  if (feedbackFormRef.value) {
    feedbackFormRef.value.resetFields()
  }
  Object.assign(feedbackForm, {
    type: '',
    title: '',
    content: '',
    contact: ''
  })
}

// 加载反馈历史
const loadFeedbackHistory = async () => {
  try {
    const token = localStorage.getItem('token')
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {}
    
    const response = await axios.get('/api/feedback', { headers })
    
    if (response.data.success) {
      feedbackHistory.value = response.data.data.list || response.data.data
    }
  } catch (error) {
    console.error('加载反馈历史失败:', error)
    if (error.response?.status === 401) {
      // 使用模拟数据
      feedbackHistory.value = [
        {
          id: 1,
          type: 'suggestion',
          title: '希望增加更多技术指标',
          content: '建议在K线图中增加MACD、KDJ等更多技术指标，方便进行技术分析。',
          status: 'resolved',
          createdAt: '2024-01-20T10:30:00Z',
          reply: '感谢您的建议，我们已经在新版本中增加了更多技术指标。'
        },
        {
          id: 2,
          type: 'bug',
          title: '交易页面偶尔卡顿',
          content: '在使用交易功能时，页面偶尔会出现卡顿现象，特别是在数据更新频繁的时候。',
          status: 'processing',
          createdAt: '2024-01-18T14:15:00Z'
        }
      ]
    }
  }
}

// 生命周期
onMounted(() => {
  loadFeedbackHistory()
})
</script>

<style scoped>
.feedback-page {
  padding: var(--content-padding);
  width: 100%;
}

.page-header {
  margin-bottom: 30px;
  text-align: center;
}

.page-header h1 {
  color: #333;
  margin-bottom: 10px;
}

.page-header p {
  color: #666;
  font-size: 16px;
}

.feedback-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 30px;
}

.feedback-card,
.history-card {
  height: fit-content;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.feedback-list {
  max-height: 600px;
  overflow-y: auto;
}

.feedback-item {
  padding: 15px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  margin-bottom: 15px;
  background: #fafafa;
}

.feedback-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.feedback-title {
  font-weight: 600;
  color: #333;
}

.feedback-meta {
  display: flex;
  gap: 15px;
  margin-bottom: 10px;
  font-size: 12px;
  color: #666;
}

.feedback-content-preview {
  color: #555;
  line-height: 1.5;
  margin-bottom: 10px;
}

.feedback-reply {
  background: #f0f9ff;
  padding: 12px;
  border-radius: var(--radius-sm);
  border-left: 3px solid #3b82f6;
  margin-top: 10px;
}

.reply-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  color: #1e40af;
  margin-bottom: 8px;
  font-size: 13px;
}

.reply-time {
  font-weight: normal;
  font-size: 12px;
  color: #64748b;
}

.reply-content {
  color: #374151;
  line-height: 1.6;
  margin-bottom: 8px;
  white-space: pre-wrap;
}

.reply-admin {
  font-size: 12px;
  color: #64748b;
  text-align: right;
}

.empty-state {
  text-align: center;
  padding: 40px 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .feedback-content {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  
  .feedback-page {
    padding: 15px;
  }
}

/* 滚动条样式 */
.feedback-list::-webkit-scrollbar {
  width: 6px;
}

.feedback-list::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: var(--radius-sm);
}

.feedback-list::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: var(--radius-sm);
}

.feedback-list::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>