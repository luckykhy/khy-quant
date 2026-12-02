<template>
  <div class="mobile-layout">
    <MobileNav />
    
    <el-container>
      <el-main class="main-content">
        <!-- 移动端顶部栏 -->
        <div class="mobile-header" v-if="isMobile">
          <div class="header-left">
            <span class="page-title">{{ pageTitle }}</span>
          </div>
          <div class="header-right">
            <el-badge :value="notificationCount" :hidden="notificationCount === 0">
              <el-icon :size="24" @click="showNotifications">
                <Bell />
              </el-icon>
            </el-badge>
          </div>
        </div>

        <!-- 页面内容 -->
        <div class="page-content" :class="{ 'mobile-padding': isMobile }">
          <slot></slot>
        </div>

        <!-- 移动端底部导航栏 -->
        <div class="mobile-bottom-nav" v-if="isMobile">
          <div 
            class="nav-item" 
            :class="{ active: isActive('/dashboard') }"
            @click="navigate('/dashboard')"
          >
            <el-icon :size="24"><Odometer /></el-icon>
            <span>主页</span>
          </div>
          <div 
            class="nav-item" 
            :class="{ active: isActive('/strategies') }"
            @click="navigate('/strategies')"
          >
            <el-icon :size="24"><Document /></el-icon>
            <span>策略</span>
          </div>
          <div 
            class="nav-item" 
            :class="{ active: isActive('/trading') }"
            @click="navigate('/trading')"
          >
            <el-icon :size="24"><TrendCharts /></el-icon>
            <span>交易</span>
          </div>
          <div 
            class="nav-item" 
            :class="{ active: isActive('/profile') }"
            @click="navigate('/profile')"
          >
            <el-icon :size="24"><UserFilled /></el-icon>
            <span>我的</span>
          </div>
        </div>
      </el-main>
    </el-container>

    <!-- 通知抽屉 -->
    <el-drawer
      v-model="notificationDrawer"
      title="通知"
      :size="isMobile ? '90%' : '400px'"
      direction="rtl"
    >
      <div class="notifications-list">
        <div 
          v-for="notification in notifications" 
          :key="notification.id"
          class="notification-item"
          @click="handleNotificationClick(notification)"
        >
          <div class="notification-icon">
            <el-icon :size="20" :color="getNotificationColor(notification.type)">
              <component :is="getNotificationIcon(notification.type)" />
            </el-icon>
          </div>
          <div class="notification-content">
            <div class="notification-title">{{ notification.title }}</div>
            <div class="notification-message">{{ notification.message }}</div>
            <div class="notification-time">{{ formatTime(notification.createdAt) }}</div>
          </div>
          <div class="notification-badge" v-if="!notification.read"></div>
        </div>
        <el-empty v-if="notifications.length === 0" description="暂无通知" />
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MobileNav from './MobileNav.vue'

const route = useRoute()
const router = useRouter()

const isMobile = ref(false)
const notificationDrawer = ref(false)
const notificationCount = ref(3) // 示例数据
const notifications = ref([
  {
    id: 1,
    type: 'success',
    title: '回测完成',
    message: '策略"多箱体突破"回测已完成',
    createdAt: new Date(),
    read: false
  },
  {
    id: 2,
    type: 'warning',
    title: '系统提示',
    message: '您的账户余额不足',
    createdAt: new Date(Date.now() - 3600000),
    read: false
  },
  {
    id: 3,
    type: 'info',
    title: '新公告',
    message: '系统将于今晚22:00进行维护',
    createdAt: new Date(Date.now() - 7200000),
    read: true
  }
])

// 页面标题
const pageTitle = computed(() => {
  const titles = {
    '/dashboard': '主页',
    '/strategies': '策略管理',
    '/trading': '交易管理',
    '/data-sources': '数据源',
    '/announcements': '公告管理',
    '/feedback': '反馈管理',
    '/users': '用户管理',
    '/profile': '个人中心'
  }
  return titles[route.path] || 'KHY-Quant'
})

// 检测是否是移动端
const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768
}

// 判断菜单是否激活
const isActive = (path) => {
  return route.path === path || route.path.startsWith(path + '/')
}

// 导航
const navigate = (path) => {
  router.push(path)
}

// 显示通知
const showNotifications = () => {
  notificationDrawer.value = true
}

// 处理通知点击
const handleNotificationClick = (notification) => {
  notification.read = true
  notificationCount.value = notifications.value.filter(n => !n.read).length
  // 这里可以添加跳转逻辑
}

// 获取通知图标
const getNotificationIcon = (type) => {
  const icons = {
    success: 'SuccessFilled',
    warning: 'WarningFilled',
    error: 'CircleCloseFilled',
    info: 'InfoFilled'
  }
  return icons[type] || 'InfoFilled'
}

// 获取通知颜色
const getNotificationColor = (type) => {
  const colors = {
    success: '#67c23a',
    warning: '#e6a23c',
    error: '#f56c6c',
    info: '#409eff'
  }
  return colors[type] || '#409eff'
}

// 格式化时间
const formatTime = (date) => {
  const now = new Date()
  const diff = now - new Date(date)
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  return new Date(date).toLocaleDateString('zh-CN')
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.mobile-layout {
  min-height: 100vh;
  background: var(--bg-secondary);
}

.el-container {
  min-height: 100vh;
}

.main-content {
  padding: 0;
  background: var(--bg-secondary);
}

/* 移动端顶部栏 */
.mobile-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: white;
  padding: 12px 16px 12px 72px; /* 左侧留空给菜单按钮 */
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  border-bottom: 1px solid var(--border-light);
}

.header-left {
  flex: 1;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.header-right .el-icon {
  cursor: pointer;
  color: var(--text-secondary);
  transition: color 0.3s;
}

.header-right .el-icon:hover {
  color: var(--primary-color);
}

/* 页面内容 */
.page-content {
  min-height: calc(100vh - 120px);
}

.page-content.mobile-padding {
  padding: 16px;
  padding-bottom: 80px; /* 为底部导航栏留空间 */
}

/* 移动端底部导航栏 */
.mobile-bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: white;
  display: flex;
  justify-content: space-around;
  align-items: center;
  height: 60px;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.08);
  border-top: 1px solid var(--border-light);
  padding-bottom: env(safe-area-inset-bottom);
}

.nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
  color: var(--text-tertiary);
  transition: all 0.3s;
  padding: 8px 0;
}

.nav-item span {
  font-size: 12px;
}

.nav-item.active {
  color: var(--primary-color);
}

.nav-item.active .el-icon {
  transform: scale(1.1);
}

.nav-item:active {
  transform: scale(0.95);
}

/* 通知列表 */
.notifications-list {
  padding: 0;
}

.notification-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid var(--border-light);
  cursor: pointer;
  transition: background 0.3s;
  position: relative;
}

.notification-item:hover {
  background: var(--bg-secondary);
}

.notification-item:last-child {
  border-bottom: none;
}

.notification-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--bg-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.notification-content {
  flex: 1;
}

.notification-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.notification-message {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 4px;
  line-height: 1.4;
}

.notification-time {
  font-size: 12px;
  color: var(--text-tertiary);
}

.notification-badge {
  position: absolute;
  top: 20px;
  right: 16px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--danger-color);
}

/* 桌面端样式 */
@media (min-width: 769px) {
  .mobile-header,
  .mobile-bottom-nav {
    display: none;
  }

  .page-content {
    padding: 24px;
  }

  .main-content {
    margin-left: 200px;
  }
}

/* 响应式调整 */
@media (max-width: 768px) {
  .el-drawer__header {
    padding: 16px;
    margin-bottom: 0;
  }

  .el-drawer__body {
    padding: 0;
  }
}
</style>
