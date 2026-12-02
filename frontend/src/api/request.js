import axios from 'axios'
import { useUserStore } from '@/stores/user'
import { ElLoading, ElMessage } from 'element-plus'
import router from '@/router'
import { getFriendlyErrorMessage } from '@/utils/errorMessage'

const request = axios.create({
  baseURL: '/api',
  timeout: 120000 // 120秒（2分钟）
})

let pendingCount = 0
let loadingInstance = null

function startGlobalLoading(config) {
  if (config?.silentLoading) return
  pendingCount += 1
  if (pendingCount === 1) {
    loadingInstance = ElLoading.service({
      lock: true,
      text: '加载中...',
      background: 'rgba(255, 255, 255, 0.45)'
    })
  }
}

function stopGlobalLoading(config) {
  if (config?.silentLoading) return
  pendingCount = Math.max(0, pendingCount - 1)
  if (pendingCount === 0 && loadingInstance) {
    loadingInstance.close()
    loadingInstance = null
  }
}

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    startGlobalLoading(config)
    const userStore = useUserStore()
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }
    return config
  },
  (error) => {
    stopGlobalLoading(error?.config)
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    stopGlobalLoading(response?.config)
    return response.data
  },
  (error) => {
    stopGlobalLoading(error?.config)
    if (error.response) {
      const { status, data } = error.response
      
      if (status === 401) {
        const userStore = useUserStore()
        userStore.logout()
        ElMessage.error('登录已过期，请重新登录')
        router.push('/login')
      } else {
        ElMessage.error(data?.message || getFriendlyErrorMessage(error, '请求失败'))
      }
    } else {
      ElMessage.error(getFriendlyErrorMessage(error, '网络错误，请检查网络连接'))
    }
    
    return Promise.reject(error)
  }
)

export default request
