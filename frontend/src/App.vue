<template>
  <GlobalErrorBoundary>
    <router-view />
  </GlobalErrorBoundary>
  <!-- 🔥 全局同步通知组件 -->
  <SyncNotification />
</template>

<script setup>
import { onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import SyncNotification from '@/components/SyncNotification.vue'
import GlobalErrorBoundary from '@/components/GlobalErrorBoundary.vue'

const userStore = useUserStore()

// 应用启动时获取用户信息
onMounted(async () => {
  console.log('=== App.vue 启动 ===')
  console.log('Token存在:', !!userStore.token)
  console.log('用户信息存在:', !!userStore.user)
  console.log('是否已认证:', userStore.isAuthenticated())
  
  // 如果有token但没有用户信息，则获取用户信息
  if (userStore.isAuthenticated() && !userStore.user) {
    console.log('有token但无用户信息，开始获取...')
    try {
      await userStore.fetchUserInfo()
      console.log('App.vue - 用户信息获取成功:', userStore.user)
    } catch (error) {
      console.error('App.vue - 获取用户信息失败:', error)
      // 如果获取失败，可能token已过期，清除登录状态
      userStore.logout()
    }
  } else {
    console.log('无需获取用户信息')
  }
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html,
body,
#app {
  width: 100%;
  overflow-x: hidden;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #f5f7fa;
}

#app {
  min-height: 100vh;
}
</style>
