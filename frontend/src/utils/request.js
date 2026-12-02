import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

// 动态获取API基础URL - 在运行时计算,不在构建时
function getBaseURL() {
  // 🔥 修复：开发环境和生产环境都使用相对路径 /api
  // 开发环境：由Vite代理转发到 http://localhost:3000
  // 生产环境：前后端在同一域名下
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

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    // 从pinia store获取token
    const userStore = useUserStore()
    const token = userStore.token
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    return config
  },
  (error) => {
    console.error('请求拦截器错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    // 直接返回响应数据
    return response.data
  },
  (error) => {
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
          ElMessage.error(data?.message || '请求失败')
      }
    } else if (error.request) {
      // 网络错误
      ElMessage.error('网络连接失败，请检查网络')
    } else {
      // 其他错误
      ElMessage.error('请求配置错误')
    }
    
    return Promise.reject(error)
  }
)

export default request