import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))

  const isAuthenticated = computed(() => !!token.value)

  function login(username, password) {
    // 默认账户 admin/admin
    if (username === 'admin' && password === 'admin') {
      const userData = {
        id: 1,
        username: 'admin',
        role: 'admin'
      }
      
      token.value = 'mock-token-' + Date.now()
      user.value = userData
      
      localStorage.setItem('token', token.value)
      localStorage.setItem('user', JSON.stringify(userData))
      
      return Promise.resolve(userData)
    } else {
      return Promise.reject(new Error('用户名或密码错误'))
    }
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  // SSO 登录（预留接口）
  function ssoLogin(ssoToken) {
    // 未来接入 SSO 时使用
    return Promise.resolve({
      id: 1,
      username: 'sso-user',
      role: 'user'
    })
  }

  return {
    token,
    user,
    isAuthenticated,
    login,
    logout,
    ssoLogin
  }
})
