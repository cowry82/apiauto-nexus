import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import App from './App.vue'
import router from './router'
import './assets/styles/global.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(ElementPlus, {
  locale: zhCn,
})

// 全局错误处理 - 忽略浏览器扩展（如 MetaMask）产生的错误
app.config.errorHandler = (err, vm, info) => {
  const errorMessage = err.toString()
  // 忽略 inpage.js 相关的错误（来自浏览器扩展）
  if (errorMessage.includes('inpage.js') || errorMessage.includes('Origin not allowed')) {
    console.warn('忽略浏览器扩展错误:', err)
    return
  }
  // 其他错误正常处理
  console.error('应用错误:', err, info)
}

app.mount('#app')
