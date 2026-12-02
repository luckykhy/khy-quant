import axios from 'axios'
import { ElLoading, ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { getFriendlyErrorMessage } from './errorMessage'

// Detect Capacitor native app environment
function isCapacitorNative() {
  return typeof window !== 'undefined' && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()
}

function getBaseURL() {
  // Capacitor native app: connect to hosted backend (cannot run Express on mobile)
  if (isCapacitorNative()) {
    const serverUrl = localStorage.getItem('khy_backend_url') || 'https://khyquant.top'
    return `${serverUrl}/api`
  }
  // Web / Electron: use relative path (proxied by Vite dev server or Nginx)
  return '/api'
}

// 创建axios实例 - 使用函数调用而不是常量,确保在运行时计算
const request = axios.create({
  baseURL: getBaseURL(),
  timeout: 120000, // 增加到120秒（2分钟），支持大量历史数据加载
  headers: {
    'Content-Type': 'application/json'
  }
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
    // 从pinia store获取token
    const userStore = useUserStore()
    const token = userStore.token
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    return config
  },
  (error) => {
    stopGlobalLoading(error?.config)
    console.error('请求拦截器错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    stopGlobalLoading(response?.config)
    // 直接返回响应数据
    return response.data
  },
  (error) => {
    stopGlobalLoading(error?.config)
    console.error('响应拦截器错误:', error)
    
    // 处理不同的错误状态码
    if (error.response) {
      const { status, data } = error.response
      
      switch (status) {
        case 401:
          // 未授权，清除token并跳转到登录页
          const userStore = useUserStore()
          userStore.logout()
          ElMessage.error('登录已过期，请重新登录')
          // 如果不在登录页面，则跳转到登录页面
          if (window.location.hash !== '#/login') {
            window.location.href = '/#/login'
          }
          break
        case 403:
          ElMessage.error('权限不足')
          break
        case 404:
          ElMessage.error('请求的资源不存在')
          break
        case 500:
          ElMessage.error('服务器内部错误')
          break
        default:
          ElMessage.error(data?.message || getFriendlyErrorMessage(error, '请求失败'))
      }
    } else if (error.request) {
      // 网络错误
      ElMessage.error(getFriendlyErrorMessage(error, '网络连接失败，请检查网络'))
    } else {
      // 其他错误
      ElMessage.error(getFriendlyErrorMessage(error, '请求配置错误'))
    }
    
    return Promise.reject(error)
  }
)

export default request
