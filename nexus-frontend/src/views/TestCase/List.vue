<template>
  <div class="test-case-list">
    <el-card>
      <!-- Tab 切换 -->
      <el-tabs v-model="activeCategory" @tab-change="handleCategoryChange" style="margin-bottom: 16px;">
        <el-tab-pane label="全部" name="">
          <template #label>
            <span><el-icon><Menu /></el-icon> 全部</span>
          </template>
        </el-tab-pane>
        <el-tab-pane
          v-for="cat in categoryList"
          :key="cat.categoryKey"
          :label="cat.categoryName"
          :name="cat.categoryKey"
        >
          <template #label>
            <span><el-icon><Coin /></el-icon> {{ cat.categoryName }}</span>
          </template>
        </el-tab-pane>
      </el-tabs>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-input
          v-model="searchForm.apiName"
          placeholder="按接口名称搜索"
          style="width: 200px;"
          clearable
          @clear="handleSearch"
        />
        <el-input
          v-model="searchForm.uri"
          placeholder="按 URI 搜索"
          style="width: 200px;"
          clearable
          @clear="handleSearch"
        />
        <el-select
          v-model="searchForm.tags"
          placeholder="标签"
          style="width: 120px;"
          clearable
          @change="handleSearch"
        >
          <el-option
            v-for="tag in tagOptions"
            :key="tag"
            :label="tag"
            :value="tag"
          />
        </el-select>
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
        <el-button type="success" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          添加用例
        </el-button>
      </div>

      <!-- 表格 -->
      <el-table
        v-loading="loading"
        :data="tableData"
        style="width: 100%"
        border
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="用例名称" min-width="150" />
        <el-table-column prop="apiName" label="关联接口" min-width="150" />
        <el-table-column prop="uri" label="URI" min-width="150" />
        <el-table-column prop="method" label="方法" width="80">
          <template #default="{ row }">
            <el-tag :type="getMethodType(row.method)" size="small">
              {{ row.method }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="category" label="分类" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.category === 'spot' ? 'warning' : 'primary'" size="small">
              {{ getCategoryName(row.category) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="tags" label="标签" width="100" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.tags" type="info" size="small">{{ row.tags }}</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="requestParams" label="请求参数" min-width="120">
          <template #default="{ row }">
            <el-tooltip :content="JSON.stringify(row.requestParams)" placement="top">
              <span class="json-preview">{{ formatJson(row.requestParams) }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column prop="assertionCondition" label="断言条件" min-width="120">
          <template #default="{ row }">
            <el-tooltip :content="getAssertionTooltip(row)" placement="top">
              <span class="json-preview">{{ formatAssertion(row) }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEdit(row)">
              编辑
            </el-button>
            <el-button type="success" size="small" @click="handleExecute(row)">
              执行
            </el-button>
            <el-button type="danger" size="small" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSearch"
          @current-change="handleSearch"
        />
      </div>
    </el-card>

    <!-- 测试用例表单组件 -->
    <TestCaseFormDialog
      v-model="dialogVisible"
      :test-case="currentTestCase"
      :show-keep-dialog="true"
      :show-debug="true"
      @success="handleCaseFormSuccess"
      @close="handleCaseFormClose"
    />

    <!-- 执行配置对话框 -->
    <el-dialog
      v-model="executeConfigVisible"
      title="执行配置"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form ref="executeConfigFormRef" label-width="100px">
        <el-form-item label="测试环境" required>
          <el-select
            v-model="executeConfigForm.environmentId"
            placeholder="选择测试环境"
            filterable
            style="width: 100%;"
          >
            <el-option
              v-for="item in environmentList"
              :key="item.id"
              :label="`${item.name} (${item.baseUrl})`"
              :value="item.id"
            >
              <span style="float: left">{{ item.name }}</span>
              <span style="float: right; color: #8492a6; font-size: 13px">
                {{ item.baseUrl }}
              </span>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="验签方式">
          <el-select
            v-model="executeConfigForm.signerConfigId"
            placeholder="选择验签方式"
            filterable
            style="width: 100%;"
            clearable
          >
            <el-option
              v-for="item in signerList"
              :key="item.id"
              :label="`${item.name} (${item.type})`"
              :value="item.id"
            >
              <span style="float: left">{{ item.name }}</span>
              <span style="float: right; color: #8492a6; font-size: 13px">
                {{ item.type }}
              </span>
            </el-option>
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="executeConfigVisible = false">取消</el-button>
        <el-button type="primary" @click="handleExecuteConfirm" :loading="executing">
          开始执行
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Plus, Menu, Coin, DataBoard } from '@element-plus/icons-vue'
import { testCaseApi, environmentApi, signerConfigApi, tagConfigApi, categoryConfigApi } from '@/api'
import request from '@/utils/request'
import TestCaseFormDialog from '@/components/TestCaseFormDialog.vue'

const loading = ref(false)
const dialogVisible = ref(false)
const executeConfigVisible = ref(false)
const executing = ref(false)
const currentTestCase = ref(null)
const environmentList = ref([])
const signerList = ref([])
const activeCategory = ref('')
const tagOptions = ref([])
const categoryList = ref([])

const getCategoryName = (key) => {
  if (!key) return '-'
  const cat = categoryList.value.find(c => c.categoryKey === key)
  return cat ? cat.categoryName : key
}

const executeConfigForm = reactive({
  environmentId: null,
  signerConfigId: null
})

const searchForm = reactive({
  apiName: '',
  uri: '',
  tags: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const tableData = ref([])
const apiList = ref([])

const getMethodType = (method) => {
  const types = {
    'GET': 'success',
    'POST': 'primary',
    'PUT': 'warning',
    'DELETE': 'danger',
    'PATCH': 'info'
  }
  return types[method] || 'info'
}

const getStatusType = (status) => {
  const types = {
    'pending': 'info',
    'pass': 'success',
    'fail': 'danger'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    'pending': '待执行',
    'pass': '通过',
    'fail': '失败'
  }
  return texts[status] || status
}

const formatJson = (data) => {
  if (!data) return '-'
  try {
    const str = typeof data === 'string' ? data : JSON.stringify(data)
    const parsed = JSON.parse(str)
    const keys = Object.keys(parsed)
    return keys.length > 0 ? `{ ${keys.length} 项 }` : '{}'
  } catch (error) {
    return '-'
  }
}

const formatAssertion = (row) => {
  // 优先从 expectedResult 中获取多个断言
  if (row.expectedResult && typeof row.expectedResult === 'object') {
    const expectedResult = typeof row.expectedResult === 'string' 
      ? JSON.parse(row.expectedResult) 
      : row.expectedResult
    
    if (expectedResult && expectedResult.assertions && Array.isArray(expectedResult.assertions)) {
      const count = expectedResult.assertions.length
      return `${count} 个断言`
    }
  }
  
  // 如果没有多个断言，从 assertionCondition 中获取单个断言
  if (row.assertionCondition) {
    try {
      const condition = typeof row.assertionCondition === 'string' 
        ? JSON.parse(row.assertionCondition) 
        : row.assertionCondition
      
      if (condition && condition.type) {
        return `${condition.type} 断言`
      }
    } catch (error) {
      console.error('解析断言条件失败:', error)
    }
  }
  
  return '-'
}

const getAssertionTooltip = (row) => {
  // 优先从 expectedResult 中获取多个断言
  if (row.expectedResult && typeof row.expectedResult === 'object') {
    const expectedResult = typeof row.expectedResult === 'string' 
      ? JSON.parse(row.expectedResult) 
      : row.expectedResult
    
    if (expectedResult && expectedResult.assertions && Array.isArray(expectedResult.assertions)) {
      return JSON.stringify(expectedResult.assertions, null, 2)
    }
  }
  
  // 如果没有多个断言，从 assertionCondition 中获取单个断言
  if (row.assertionCondition) {
    try {
      const condition = typeof row.assertionCondition === 'string' 
        ? JSON.parse(row.assertionCondition) 
        : row.assertionCondition
      
      if (condition && condition.type) {
        return JSON.stringify(condition, null, 2)
      }
    } catch (error) {
      console.error('解析断言条件失败:', error)
    }
  }
  
  return '无断言'
}

const loadApiList = async () => {
  try {
    const data = await request.get('/api-interfaces')
    apiList.value = data.list || data || []
  } catch (error) {
    console.error('加载 API 列表失败:', error)
  }
}

const loadEnvironmentList = async () => {
  try {
    const data = await environmentApi.getAll({ pageSize: 100 })
    environmentList.value = data.list || data || []
  } catch (error) {
    console.error('加载环境配置列表失败:', error)
    environmentList.value = []
  }
}

const loadSignerList = async () => {
  try {
    const data = await signerConfigApi.getAll({ pageSize: 100 })
    signerList.value = data.list || data || []
  } catch (error) {
    console.error('加载签名配置列表失败:', error)
    signerList.value = []
  }
}

const loadTagOptions = async () => {
  try {
    const data = await tagConfigApi.getAll({ category: activeCategory.value || undefined })
    const list = data.list || data || []
    tagOptions.value = [...new Set(list.map(item => item.tagName))]
  } catch (error) {
    console.error('加载标签配置失败:', error)
    tagOptions.value = []
  }
}

const handleCategoryChange = () => {
  searchForm.tags = ''
  loadTagOptions()
  handleSearch()
}

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      ...searchForm,
      category: activeCategory.value || undefined,
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    const data = await testCaseApi.getAll(params)
    console.log('测试用例数据:', data)
    tableData.value = data.list || data || []
    console.log('表格数据:', tableData.value)
    pagination.total = data.total || (Array.isArray(data) ? data.length : 0)
  } catch (error) {
    console.error('加载数据失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleAdd = () => {
  currentTestCase.value = null
  dialogVisible.value = true
}

const handleEdit = (row) => {
  currentTestCase.value = row
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该测试用例吗？', '提示', {
      type: 'warning'
    })
    await testCaseApi.delete(row.id)
    ElMessage.success('删除成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      // 处理测试任务关联的错误
      if (error.response?.data?.relatedTasks) {
        const relatedTasks = error.response.data.relatedTasks
        const taskListHtml = relatedTasks.map(task => 
          `<li style="margin: 5px 0;">${task.name} (ID: ${task.id})</li>`
        ).join('')
        
        ElMessageBox.alert(
          `<div style="line-height: 1.8;">
            <p><strong>无法删除测试用例</strong></p>
            <p>该用例已被以下测试任务关联：</p>
            <ul style="padding-left: 20px; margin: 10px 0;">
              ${taskListHtml}
            </ul>
            <p style="color: #E6A23C; margin-top: 10px;">
              <strong>请先在测试任务管理中取消关联，然后再删除该测试用例</strong>
            </p>
          </div>`,
          '删除失败',
          {
            dangerouslyUseHTMLString: true,
            type: 'warning',
            confirmButtonText: '知道了'
          }
        )
      } else if (error.response?.data?.message) {
        ElMessage.error(error.response.data.message)
      } else {
        ElMessage.error('删除失败：' + error.message)
      }
    }
  }
}

const handleExecute = async (row) => {
  // 先加载环境和签名配置列表
  await loadEnvironmentList()
  await loadSignerList()
  
  // 重置配置表单
  executeConfigForm.environmentId = null
  executeConfigForm.signerConfigId = null
  
  // 设置当前测试用例
  currentTestCase.value = row
  
  // 显示配置对话框
  executeConfigVisible.value = true
}

const handleExecuteConfirm = async () => {
  // 验证配置
  if (!executeConfigForm.environmentId) {
    ElMessage.warning('请选择测试环境')
    return
  }
  
  executing.value = true
  
  try {
    // 执行测试用例，传入环境配置和签名配置
    const result = await testCaseApi.execute(currentTestCase.value.id, {
      environmentId: executeConfigForm.environmentId,
      signerConfigId: executeConfigForm.signerConfigId
    })
    
    ElMessage.success('执行成功')
    console.log('执行结果:', result)
    
    // 刷新数据
    loadData()
  } catch (error) {
    ElMessage.error('执行失败：' + error.message)
  } finally {
    executing.value = false
    executeConfigVisible.value = false
  }
}

const handleCaseFormSuccess = ({ keepDialog }) => {
  if (!keepDialog) {
    dialogVisible.value = false
    currentTestCase.value = null
  } else {
    currentTestCase.value = null
  }
  loadData()
}

const handleCaseFormClose = () => {
  currentTestCase.value = null
}

const loadCategoryConfigs = async () => {
  try {
    const data = await categoryConfigApi.getAll()
    categoryList.value = data || []
  } catch (error) {
    console.error('加载分类配置失败:', error)
  }
}

onMounted(() => {
  loadCategoryConfigs()
  loadApiList()
  loadTagOptions()
  loadData()
})
</script>

<style scoped>
.test-case-list {
  padding: 20px;
}

.search-bar {
  margin-bottom: 20px;
  display: flex;
  gap: 10px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.form-footer {
  display: flex;
  align-items: center;
  gap: 10px;
}

.json-editor {
  font-family: 'Courier New', Courier, monospace;
}

.json-preview {
  color: #606266;
  font-size: 12px;
  cursor: pointer;
  border-bottom: 1px dashed #dcdfe6;
}

.json-preview:hover {
  color: #409eff;
  border-bottom-color: #409eff;
}
</style>
