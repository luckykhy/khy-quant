import { defineStore } from 'pinia'
import { ref } from 'vue'
import { login, register, getCurrentUser, logout as logoutAPI } from '@/api/auth'

export const useUserStore = defineStore('user', () => {
  const user = ref(null)
  const token = ref(localStorage.getItem('token') || '')

  const isAuthenticated = () => {
    return !!token.value
  }

  const setUser = (userData) => {
    user.value = userData
  }

  const setToken = (newToken) => {
    token.value = newToken
    if (newToken) {
      localStorage.setItem('token', newToken)
    } else {
      localStorage.removeItem('token')
    }
  }

  const loginUser = async (credentials) => {
    try {
      const response = await login(credentials)
      console.log('登录响应:', response) // 调试日志
      
      // 响应拦截器已经返回了response.data，所以直接访问response
      if (response.success && response.data) {
        setToken(response.data.token)
        setUser(response.data.user)
        return response
      } else {
        throw new Error(response.message || '登录失败')
      }
    } catch (error) {
      console.error('登录错误:', error)
      throw error
    }
  }

  const registerUser = async (userData) => {
    try {
      const response = await register(userData)
      console.log('注册响应:', response) // 调试日志
      
      // 响应拦截器已经返回了response.data，所以直接访问response
      if (response.success && response.data) {
        setToken(response.data.token)
        setUser(response.data.user)
        return response
      } else {
        throw new Error(response.message || '注册失败')
      }
    } catch (error) {
      console.error('注册错误:', error)
      throw error
    }
  }

  const logout = async () => {
    try {
      // 如果有token，调用后端退出登录API记录日志
      if (token.value) {
        await logoutAPI().catch(error => {
          console.warn('退出登录API调用失败:', error)
        })
      }
    } catch (error) {
      console.warn('退出登录时记录日志失败:', error)
    } finally {
      // 无论API调用是否成功，都清除本地状态
      setUser(null)
      setToken('')
    }
  }

  const fetchUserInfo = async () => {
    try {
      console.log('开始获取用户信息...')
      console.log('当前token:', token.value ? token.value.substring(0, 50) + '...' : '无token')
      
      const response = await getCurrentUser()
      console.log('获取用户信息响应:', response) // 调试日志
      
      // 响应拦截器已经返回了response.data，所以直接访问response
      if (response.success && response.data) {
        setUser(response.data)
        console.log('用户信息设置成功:', response.data)
      } else {
        console.error('响应格式错误:', response)
        throw new Error(response.message || '获取用户信息失败')
      }
      return response
    } catch (error) {
      console.error('获取用户信息失败:', error)
      logout()
      throw error
    }
  }

  return {
    user,
    token,
    isAuthenticated,
    setUser,
    setToken,
    loginUser,
    registerUser,
    logout,
    fetchUserInfo
  }
})
