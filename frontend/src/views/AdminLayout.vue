<template>
  <el-container class="admin-layout-container">
    <el-aside width="200px" class="admin-sidebar">
      <div class="admin-logo">
        <h3>管理员控制台</h3>
      </div>
      <el-menu
        :default-active="activeMenu"
        router
        background-color="#1f2d3d"
        text-color="#bfcbd9"
        active-text-color="#409eff"
      >
        <el-menu-item index="/admin/dashboard">
          <el-icon><Odometer /></el-icon>
          <span>管理概览</span>
        </el-menu-item>
        <el-menu-item index="/admin/announcements">
          <el-icon><Bell /></el-icon>
          <span>公告管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/feedback">
          <el-icon><ChatDotRound /></el-icon>
          <span>反馈管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/users">
          <el-icon><User /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/system">
          <el-icon><Setting /></el-icon>
          <span>系统设置</span>
        </el-menu-item>
        <el-menu-item index="/admin/logs">
          <el-icon><List /></el-icon>
          <span>系统日志</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    
    <el-container>
      <el-header class="admin-header">
        <div class="admin-header-content">
          <div class="admin-header-title">
            <h4>{{ pageTitle }}</h4>
          </div>
          <div class="admin-header-actions">
            <el-button type="primary" size="small" @click="goToUserSite">
              <el-icon><View /></el-icon>
              用户端
            </el-button>
            <el-dropdown @command="handleCommand">
              <span class="admin-user-info">
                <el-icon><User /></el-icon>
                {{ userStore.user?.username }}
                <el-tag type="danger" size="small" style="margin-left: 8px;">管理员</el-tag>
                <el-icon><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">个人设置</el-dropdown-item>
                  <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </el-header>
      
      <el-main class="admin-main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import { 
  Odometer, 
  Bell, 
  User, 
  Setting, 
  List, 
  View, 
  ArrowDown,
  ChatDotRound
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)

const pageTitle = computed(() => {
  const titles = {
    '/admin/dashboard': '管理概览',
    '/admin/announcements': '公告管理',
    '/admin/feedback': '反馈管理',
    '/admin/users': '用户管理',
    '/admin/system': '系统设置',
    '/admin/logs': '系统日志'
  }
  return titles[route.path] || '管理员控制台'
})

const goToUserSite = () => {
  router.push('/dashboard')
}

const handleCommand = (command) => {
  if (command === 'logout') {
    userStore.logout()
    ElMessage.success('已退出登录')
    router.push('/admin-login')
  } else if (command === 'profile') {
    router.push('/admin/profile')
  }
}
</script>

<style scoped>
.admin-layout-container {
  height: 100vh;
}

.admin-sidebar {
  background-color: #1f2d3d;
  overflow-y: auto;
}

.admin-logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background-color: #0d1a26;
  border-bottom: 1px solid #304156;
}

.admin-logo h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.admin-header {
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  padding: 0;
  box-shadow: 0 1px 4px rgba(0,21,41,.08);
}

.admin-header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 100%;
  padding: 0 20px;
}

.admin-header-title h4 {
  margin: 0;
  color: #303133;
  font-weight: 600;
}

.admin-header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.admin-user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: #303133;
  font-weight: 500;
}

.admin-main-content {
  background-color: #f0f2f5;
  padding: 24px;
  overflow-y: auto;
}

/* 管理员主题色调整 */
.admin-sidebar .el-menu-item:hover {
  background-color: #263445 !important;
}

.admin-sidebar .el-menu-item.is-active {
  background-color: #409eff !important;
}
</style>