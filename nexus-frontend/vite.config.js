import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },
  server: {
    port: 8080,
    proxy: {
      // 注意：使用正则表达式，只代理 /api/ 开头的请求（不包括 /api-interfaces）
      '^/api/': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
})
