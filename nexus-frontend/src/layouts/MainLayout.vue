<template>
  <div class="layout-container">
    <!-- 侧边栏 -->
    <el-menu
      class="sidebar"
      background-color="#001529"
      text-color="rgba(255,255,255,0.65)"
      active-text-color="#fff"
      :default-active="activeMenu"
      router
    >
      <div class="logo">
        <span>接口自动化平台</span>
      </div>
      
      <el-menu-item index="/test-plans">
        <el-icon><Calendar /></el-icon>
        <span>测试计划</span>
      </el-menu-item>
      
      <el-menu-item index="/test-tasks">
        <el-icon><Document /></el-icon>
        <span>测试任务</span>
      </el-menu-item>
      
      <el-menu-item index="/test-cases">
        <el-icon><List /></el-icon>
        <span>测试用例</span>
      </el-menu-item>
      
      <el-menu-item index="/api-interfaces">
        <el-icon><Connection /></el-icon>
        <span>接口管理</span>
      </el-menu-item>
      
      <el-menu-item index="/test-reports">
        <el-icon><DocumentCopy /></el-icon>
        <span>测试报告</span>
      </el-menu-item>
      
      <el-menu-item index="/system-config">
        <el-icon><Setting /></el-icon>
        <span>系统配置</span>
      </el-menu-item>
      
      <el-menu-item index="/tools">
        <el-icon><Tools /></el-icon>
        <span>工具集</span>
      </el-menu-item>
    </el-menu>

    <!-- 主内容区 -->
    <div class="main-content">
      <!-- 顶部导航 -->
      <div class="header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-if="currentRoute">{{ currentRoute }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        
        <div class="header-right">
          <el-dropdown>
            <span class="user-info">
              <el-avatar :size="32" icon="User" />
              <span style="margin-left: 10px;">{{ authStore.user?.username || 'Admin' }}</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleLogout">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <!-- 内容区域 -->
      <div class="content">
        <router-view />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import {
  Calendar,
  Document,
  List,
  Connection,
  DocumentCopy,
  Setting,
  SwitchButton,
  Tools
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const activeMenu = computed(() => route.path)
const currentRoute = computed(() => route.meta.title)

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.layout-container {
  display: flex;
  height: 100vh;
}

.sidebar {
  width: 220px;
  background-color: #001529;
  color: #fff;
  transition: width 0.3s;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  border-bottom: 1px solid #002140;
}

.main-content {
  flex: 1;
  overflow: auto;
  background-color: #f0f2f5;
}

.header {
  height: 60px;
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-left {
  display: flex;
  align-items: center;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  cursor: pointer;
}

.content {
  padding: 20px;
}

:deep(.el-menu) {
  border-right: none;
}

:deep(.el-menu-item) {
  height: 50px;
  line-height: 50px;
}

:deep(.el-menu-item:hover) {
  background-color: #002140;
}

:deep(.el-menu-item.is-active) {
  background-color: #1890ff;
}
</style>
