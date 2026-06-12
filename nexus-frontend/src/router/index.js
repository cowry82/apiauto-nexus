import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue')
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/test-plans',
    children: [
      {
        path: 'test-plans',
        name: 'TestPlans',
        component: () => import('@/views/TestPlan/List.vue'),
        meta: { title: '测试计划' }
      },
      {
        path: 'test-tasks',
        name: 'TestTasks',
        component: () => import('@/views/TestTask/List.vue'),
        meta: { title: '测试任务' }
      },
      {
        path: 'test-cases',
        name: 'TestCases',
        component: () => import('@/views/TestCase/List.vue'),
        meta: { title: '测试用例' }
      },
      {
        path: 'api-interfaces',
        name: 'ApiInterfaces',
        component: () => import('@/views/ApiInterface/List.vue'),
        meta: { title: '接口管理' }
      },
      {
        path: 'test-reports',
        name: 'TestReports',
        component: () => import('@/views/TestReport/List.vue'),
        meta: { title: '测试报告' }
      },
      {
        path: 'system-config',
        name: 'SystemConfig',
        component: () => import('@/views/SystemConfig/Index.vue'),
        meta: { title: '系统配置' }
      },
      {
        path: 'tools',
        name: 'Tools',
        component: () => import('@/views/Tools/Index.vue'),
        meta: { title: '工具集' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  
  if (to.path !== '/login' && !authStore.isAuthenticated) {
    next('/login')
  } else if (to.path === '/login' && authStore.isAuthenticated) {
    next('/')
  } else {
    next()
  }
})

export default router
