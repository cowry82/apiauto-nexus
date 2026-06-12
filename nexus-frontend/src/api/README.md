# 前端 API 使用指南

## 概述

前端通过 Axios 封装的 API 客户端与后端进行通信，所有 API 接口都定义在 `src/api/index.js` 中。

## 环境配置

### 1. 环境变量文件

项目使用 `.env` 文件管理环境配置：

```bash
# .env (开发环境)
VITE_API_BASE_URL=http://localhost:3000
VITE_APP_TITLE=接口自动化测试平台
VITE_APP_VERSION=1.0.0

# .env.production (生产环境)
VITE_API_BASE_URL=http://your-production-domain.com
VITE_APP_TITLE=接口自动化测试平台
VITE_APP_VERSION=1.0.0
```

### 2. 配置说明

- `VITE_API_BASE_URL`: 后端 API 基础地址
- `VITE_APP_TITLE`: 应用标题
- `VITE_APP_VERSION`: 应用版本

## API 客户端配置

### 1. 基础配置

位置：`src/utils/request.js`

```javascript
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})
```

### 2. 请求拦截器

自动添加 Token 到请求头：

```javascript
apiClient.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
```

### 3. 响应拦截器

统一处理错误：

```javascript
apiClient.interceptors.response.use(
  response => response.data,
  error => {
    // 处理 401、403、404、500 等错误
  }
)
```

## API 模块

### 1. 项目管理 (projectApi)

```javascript
import { projectApi } from '@/api'

// 获取所有项目
const projects = await projectApi.getAll()

// 获取单个项目
const project = await projectApi.getById(1)

// 创建项目
const newProject = await projectApi.create({
  name: '我的项目',
  description: '项目描述',
  status: 'active'
})

// 更新项目
await projectApi.update(1, { name: '新项目名称' })

// 删除项目
await projectApi.delete(1)
```

### 2. 环境管理 (environmentApi)

```javascript
import { environmentApi } from '@/api'

// 获取项目的所有环境
const environments = await environmentApi.getByProject(1)

// 获取单个环境
const env = await environmentApi.getById(1)

// 创建环境
const newEnv = await environmentApi.create({
  projectId: 1,
  name: '测试环境',
  baseUrl: 'https://api.example.com',
  headers: '{"Content-Type": "application/json"}'
})

// 更新环境
await environmentApi.update(1, { name: '新环境名称' })

// 删除环境
await environmentApi.delete(1)
```

### 3. API 管理 (apiApi)

```javascript
import { apiApi } from '@/api'

// 获取项目的所有 API
const apis = await apiApi.getByProject(1)

// 获取单个 API
const api = await apiApi.getById(1)

// 创建 API
const newApi = await apiApi.create({
  projectId: 1,
  name: '用户登录',
  url: '/api/login',
  method: 'POST',
  headers: '{"Content-Type": "application/json"}',
  requestBody: '{"username": "admin", "password": "123456"}'
})

// 搜索 API
const searchResult = await apiApi.search({
  name: '登录',
  url: '/api'
})
```

### 4. 测试用例管理 (testCaseApi)

```javascript
import { testCaseApi } from '@/api'

// 获取 API 的所有测试用例
const testCases = await testCaseApi.getByApi(1)

// 获取单个测试用例
const testCase = await testCaseApi.getById(1)

// 创建测试用例
const newTestCase = await testCaseApi.create({
  apiId: 1,
  name: '登录成功测试',
  method: 'POST',
  requestParams: '{"username": "admin", "password": "123456"}',
  expectedResult: '{"code": 200, "message": "登录成功"}',
  status: 'pending'
})

// 执行测试用例
const result = await testCaseApi.execute(1)

// 搜索测试用例
const searchResult = await testCaseApi.search({
  apiName: '登录',
  uri: '/api/login'
})
```

### 5. 测试任务管理 (testTaskApi)

```javascript
import { testTaskApi } from '@/api'

// 获取所有测试任务
const tasks = await testTaskApi.getAll()

// 创建测试任务
const newTask = await testTaskApi.create({
  name: '登录测试任务',
  description: '测试登录功能',
  testCaseIds: [1, 2, 3]
})

// 搜索测试任务
const searchResult = await testTaskApi.search({
  name: '登录'
})
```

### 6. 测试计划管理 (testPlanApi)

```javascript
import { testPlanApi } from '@/api'

// 获取所有测试计划
const plans = await testPlanApi.getAll()

// 创建测试计划
const newPlan = await testPlanApi.create({
  name: '每日自动化测试',
  description: '每天执行一次',
  testTaskIds: [1, 2],
  cronExpression: '0 0 2 * * ?'
})

// 执行测试计划
await testPlanApi.execute(1)

// 搜索测试计划
const searchResult = await testPlanApi.search({
  name: '每日'
})
```

### 7. 测试报告管理 (testReportApi)

```javascript
import { testReportApi } from '@/api'

// 获取测试计划的所有报告
const reports = await testReportApi.getByPlan(1)

// 获取所有报告（支持筛选）
const allReports = await testReportApi.getAll({
  startDate: '2026-03-01',
  endDate: '2026-03-18',
  testPlanId: 1
})

// 获取单个报告
const report = await testReportApi.getById(1)
```

### 8. 系统配置管理 (systemConfigApi)

```javascript
import { systemConfigApi } from '@/api'

// 获取系统配置
const config = await systemConfigApi.get()

// 更新 Lark 配置
await systemConfigApi.updateLark({
  webhook: 'https://open.feishu.cn/open-apis/bot/v2/hook/xxx',
  enabled: true,
  scenarios: ['test_report', 'task_failed']
})

// 获取环境配置
const envConfig = await systemConfigApi.getEnvironment()

// 获取签名密钥配置
const signerConfig = await systemConfigApi.getSigner()
```

### 9. 认证管理 (authApi)

```javascript
import { authApi } from '@/api'

// 登录
const { token } = await authApi.login('admin', 'admin')
localStorage.setItem('token', token)

// 登出
await authApi.logout()
localStorage.removeItem('token')

// 获取当前用户信息
const user = await authApi.getCurrentUser()
```

### 10. 健康检查 (healthApi)

```javascript
import { healthApi } from '@/api'

// 健康检查
const status = await healthApi.check()
// 返回：{ status: 'ok' }
```

## 使用示例

### Vue 组件中使用

```vue
<template>
  <div>
    <el-button @click="loadData">加载数据</el-button>
    <el-table :data="testCases">
      <el-table-column prop="name" label="用例名称" />
    </el-table>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { testCaseApi } from '@/api'
import { ElMessage } from 'element-plus'

const testCases = ref([])
const loading = ref(false)

const loadData = async () => {
  loading.value = true
  try {
    testCases.value = await testCaseApi.getAll()
  } catch (error) {
    ElMessage.error('加载失败：' + error.message)
  } finally {
    loading.value = false
  }
}
</script>
```

### 带参数查询

```javascript
// 分页查询
const { list, total } = await testCaseApi.search({
  page: 1,
  pageSize: 10,
  apiName: '登录',
  uri: '/api'
})

// 时间范围查询
const reports = await testReportApi.getAll({
  startDate: '2026-03-01',
  endDate: '2026-03-18',
  testPlanId: 1,
  page: 1,
  pageSize: 20
})
```

### 错误处理

```javascript
import { ElMessage } from 'element-plus'

try {
  await testCaseApi.create(data)
  ElMessage.success('创建成功')
} catch (error) {
  if (error.response?.status === 400) {
    ElMessage.error('请求参数错误')
  } else if (error.response?.status === 500) {
    ElMessage.error('服务器错误')
  } else {
    ElMessage.error('操作失败：' + error.message)
  }
}
```

## 请求参数格式

### GET 请求

```javascript
// 查询参数
apiClient.get('/test-cases', {
  params: {
    page: 1,
    pageSize: 10,
    apiName: '登录'
  }
})
```

### POST/PUT 请求

```javascript
// JSON 格式请求体
apiClient.post('/test-cases', {
  apiId: 1,
  name: '测试用例',
  method: 'POST',
  requestParams: '{}',
  expectedResult: '{}'
})
```

## 响应格式

所有 API 响应都经过响应拦截器处理，直接返回 `response.data`：

```javascript
// 成功响应
{
  id: 1,
  name: '测试用例',
  // ...其他字段
}

// 列表响应
{
  list: [...],
  total: 100
}
```

## 注意事项

1. **Token 管理**: 登录后将 Token 存储到 localStorage，请求拦截器会自动添加
2. **错误处理**: 响应拦截器会统一处理常见错误，但建议在组件中也添加错误处理
3. **超时设置**: 默认超时 30 秒，可在创建 apiClient 时修改
4. **环境变量**: 使用 `import.meta.env.VITE_API_BASE_URL` 获取环境变量
5. **跨域问题**: 开发环境通过 Vite 代理解决，生产环境需要后端配置 CORS

## 常见问题

### 1. 如何修改 API 基础地址？

修改 `.env` 文件中的 `VITE_API_BASE_URL`，重启开发服务器。

### 2. 如何处理大文件上传？

使用 `FormData` 并设置合适的 `Content-Type`：

```javascript
const formData = new FormData()
formData.append('file', file)
await apiClient.post('/upload', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
})
```

### 3. 如何取消请求？

使用 Axios 的 CancelToken：

```javascript
const CancelToken = axios.CancelToken
const source = CancelToken.source()

apiClient.get('/test-cases', {
  cancelToken: source.token
})

// 取消请求
source.cancel('取消原因')
```

## 开发建议

1. **统一错误处理**: 在拦截器中处理通用错误，组件中处理业务错误
2. **请求缓存**: 对于不常变化的数据，可以考虑添加缓存
3. **请求队列**: 避免短时间内发送大量请求
4. **Loading 状态**: 异步请求时添加 loading 状态提升用户体验
5. **类型定义**: 建议使用 TypeScript 定义请求和响应的类型
