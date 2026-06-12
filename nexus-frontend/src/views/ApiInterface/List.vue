<template>
  <div class="api-interface-list">
    <el-card>
      <el-tabs v-model="activeCategory" @tab-change="handleCategoryChange">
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
        <el-button type="success" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          添加接口
        </el-button>
        <el-input
          v-model="searchForm.path"
          placeholder="按接口路径搜索"
          style="width: 200px;"
          clearable
          @clear="handleSearch"
        />
        <el-select
          v-model="searchForm.method"
          placeholder="请求方法"
          style="width: 120px;"
          clearable
          @change="handleSearch"
        >
          <el-option label="GET" value="GET" />
          <el-option label="POST" value="POST" />
          <el-option label="PUT" value="PUT" />
          <el-option label="DELETE" value="DELETE" />
          <el-option label="PATCH" value="PATCH" />
        </el-select>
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
        <el-select
          v-model="searchForm.status"
          placeholder="用例状态"
          style="width: 150px;"
          clearable
          @change="handleSearch"
        >
          <el-option label="待添加用例" value="pending" />
          <el-option label="已添加用例" value="done" />
        </el-select>
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
        <el-button type="info" @click="handleRefresh">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </div>

      <!-- 统计信息 -->
      <div class="statistics">
        <el-row :gutter="20">
          <el-col :span="6">
            <el-statistic title="总接口数" :value="statistics.total" />
          </el-col>
          <el-col :span="6">
            <el-statistic title="待添加用例" :value="statistics.pending">
              <template #suffix>
                <el-tag type="warning" size="small">待处理</el-tag>
              </template>
            </el-statistic>
          </el-col>
          <el-col :span="6">
            <el-statistic title="已添加用例" :value="statistics.done">
              <template #suffix>
                <el-tag type="success" size="small">已完成</el-tag>
              </template>
            </el-statistic>
          </el-col>
          <el-col :span="6">
            <el-statistic title="完成率" :value="completionRate" :precision="1">
              <template #suffix>%</template>
            </el-statistic>
          </el-col>
        </el-row>
      </div>

      <!-- 表格 -->
      <el-table
        v-loading="loading"
        :data="tableData"
        style="width: 100%"
        border
        :height="tableHeight"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="method" label="方法" width="90">
          <template #default="{ row }">
            <el-tag :type="getMethodType(row.method)" size="small">
              {{ row.method }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="path" label="接口路径" min-width="200" show-overflow-tooltip />
        <el-table-column prop="summary" label="接口描述" min-width="200" show-overflow-tooltip />
        <el-table-column prop="category" label="分类" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.category === 'spot' ? 'warning' : 'primary'" size="small">
              {{ getCategoryName(row.category) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="tags" label="标签" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <el-tag v-if="row.tags" type="info" size="small">
              {{ row.tags }}
            </el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="用例状态" width="120">
          <template #default="{ row }">
            <el-tag :type="row.status === 'done' ? 'success' : 'warning'" size="small">
              {{ row.status === 'done' ? '已添加用例' : '待添加用例' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="340" fixed="right">
          <template #default="{ row }">
            <el-button 
              type="primary" 
              size="small" 
              @click="handleConvert(row)"
            >
              添加用例
            </el-button>
            <el-button type="info" size="small" @click="handleViewDetail(row)">
              详情
            </el-button>
            <el-button type="warning" size="small" @click="handleEdit(row)">
              编辑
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
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 添加接口对话框 -->
    <el-dialog
      v-model="addVisible"
      title="添加接口"
      width="800px"
      :close-on-click-modal="false"
    >
      <el-form ref="addFormRef" :model="addForm" :rules="addRules" label-width="120px">
        <el-form-item label="所属分类" prop="category">
          <el-select v-model="addForm.category" placeholder="请选择分类" style="width: 100%;" @change="handleAddCategoryChange">
            <el-option
              v-for="cat in categoryList"
              :key="cat.categoryKey"
              :label="cat.categoryName"
              :value="cat.categoryKey"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="请求方法" prop="method">
          <el-select v-model="addForm.method" placeholder="请选择请求方法" style="width: 100%;">
            <el-option label="GET" value="GET" />
            <el-option label="POST" value="POST" />
            <el-option label="PUT" value="PUT" />
            <el-option label="DELETE" value="DELETE" />
            <el-option label="PATCH" value="PATCH" />
          </el-select>
        </el-form-item>
        <el-form-item label="接口路径" prop="path">
          <el-input v-model="addForm.path" placeholder="/api/v1/resource" />
        </el-form-item>
        <el-form-item label="接口描述" prop="summary">
          <el-input
            v-model="addForm.summary"
            type="textarea"
            :rows="3"
            placeholder="请输入接口描述"
          />
        </el-form-item>
        <el-form-item label="标签" prop="tags">
          <el-select v-model="addForm.tags" placeholder="请选择标签" style="width: 100%;" clearable>
            <el-option
              v-for="tag in addTagOptions"
              :key="tag"
              :label="tag"
              :value="tag"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="请求">
          <el-input
            v-model="addForm.requestSchemaText"
            type="textarea"
            :rows="8"
            placeholder='请输入 JSON 格式的请求'
          />
        </el-form-item>
        <el-form-item label="响应 ">
          <el-input
            v-model="addForm.responseSchemaText"
            type="textarea"
            :rows="8"
            placeholder='请输入 JSON 格式的响应'
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveAdd" :loading="saving">
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      title="接口详情"
      width="1000px"
      :close-on-click-modal="false"
    >
      <el-descriptions :column="2" border v-if="currentInterface">
        <el-descriptions-item label="接口路径">{{ currentInterface.path }}</el-descriptions-item>
        <el-descriptions-item label="请求方法">
          <el-tag :type="getMethodType(currentInterface.method)" size="small">
            {{ currentInterface.method }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="所属分类">
          <el-tag v-if="currentInterface.category" type="primary" size="small">
            {{ getCategoryName(currentInterface.category) }}
          </el-tag>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="标签">
          <el-tag v-if="currentInterface.tags" type="info" size="small">
            {{ currentInterface.tags }}
          </el-tag>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="接口描述" :span="2">
          {{ currentInterface.summary || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="用例状态">
          <el-tag :type="currentInterface.status === 'done' ? 'success' : 'warning'" size="small">
            {{ currentInterface.status === 'done' ? '已添加用例' : '待添加用例' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ currentInterface.updatedAt }}</el-descriptions-item>
      </el-descriptions>

      <el-divider>请求 Schema</el-divider>
      <pre v-if="currentInterface?.requestSchema" class="json-viewer">{{ JSON.stringify(currentInterface.requestSchema, null, 2) }}</pre>
      <div v-else class="no-data">暂无请求 Schema</div>

      <el-divider>响应 Schema</el-divider>
      <pre v-if="currentInterface?.responseSchema" class="json-viewer">{{ JSON.stringify(currentInterface.responseSchema, null, 2) }}</pre>
      <div v-else class="no-data">暂无响应 Schema</div>

      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button type="primary" @click="handleConvert(currentInterface)">
          添加测试用例
        </el-button>
      </template>
    </el-dialog>

    <!-- 编辑对话框 -->
    <el-dialog
      v-model="editVisible"
      title="编辑接口"
      width="1200px"
      :close-on-click-modal="false"
    >
      <el-form ref="editFormRef" :model="editForm" :rules="editRules" label-width="120px">
        <el-form-item label="所属分类" prop="category">
          <el-select v-model="editForm.category" placeholder="请选择分类" style="width: 100%;" @change="handleEditCategoryChange">
            <el-option
              v-for="cat in categoryList"
              :key="cat.categoryKey"
              :label="cat.categoryName"
              :value="cat.categoryKey"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="接口路径" prop="path">
          <el-input v-model="editForm.path" />
        </el-form-item>
        <el-form-item label="请求方法" prop="method">
          <el-select v-model="editForm.method" style="width: 100%;">
            <el-option label="GET" value="GET" />
            <el-option label="POST" value="POST" />
            <el-option label="PUT" value="PUT" />
            <el-option label="DELETE" value="DELETE" />
            <el-option label="PATCH" value="PATCH" />
          </el-select>
        </el-form-item>
        <el-form-item label="接口描述">
          <el-input v-model="editForm.summary" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="标签" prop="tags">
          <el-select v-model="editForm.tags" placeholder="请选择标签" style="width: 100%;" clearable>
            <el-option
              v-for="tag in editTagOptions"
              :key="tag"
              :label="tag"
              :value="tag"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="请求">
          <el-input
            v-model="editForm.requestSchemaText"
            type="textarea"
            :rows="15"
            placeholder='请输入 JSON 格式的请求'
            class="schema-editor"
          />
        </el-form-item>

        <el-form-item label="响应">
          <el-input
            v-model="editForm.responseSchemaText"
            type="textarea"
            :rows="15"
            placeholder='请输入 JSON 格式的响应'
            class="schema-editor"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveEdit" :loading="saving">
          保存
        </el-button>
      </template>
    </el-dialog>

    <!-- 测试用例表单组件 -->
    <TestCaseFormDialog
      v-model="addCaseVisible"
      :preselected-api-id="currentApiId"
      :disable-api-select="true"
      :disable-method-select="true"
      @success="handleCaseFormSuccess"
      @close="handleCaseFormClose"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Menu, Coin, DataBoard } from '@element-plus/icons-vue'
import request from '@/utils/request'
import { tagConfigApi, categoryConfigApi } from '@/api'
import TestCaseFormDialog from '@/components/TestCaseFormDialog.vue'

const activeCategory = ref('')

const searchForm = reactive({
  path: '',
  method: '',
  tags: '',
  status: ''
})

const tableData = ref([])
const loading = ref(false)

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

const statistics = ref({
  total: 0,
  pending: 0,
  done: 0
})

const detailVisible = ref(false)
const currentInterface = ref(null)

const editVisible = ref(false)
const editFormRef = ref(null)
const saving = ref(false)
const editForm = ref({
  id: null,
  path: '',
  method: '',
  summary: '',
  tags: '',
  category: '',
  requestSchemaText: '',
  responseSchemaText: ''
})

const editRules = {
  category: [{ required: true, message: '请选择所属分类', trigger: 'change' }],
  path: [{ required: true, message: '请输入接口路径', trigger: 'blur' }],
  method: [{ required: true, message: '请选择请求方法', trigger: 'change' }],
  tags: [{ required: true, message: '请选择标签', trigger: 'change' }]
}

const addCaseVisible = ref(false)
const currentApiId = ref(null)

// 标签选项
const tagOptions = ref([])
const addTagOptions = ref([])
const editTagOptions = ref([])

// 分类列表
const categoryList = ref([])

const getCategoryName = (key) => {
  if (!key) return '-'
  const cat = categoryList.value.find(c => c.categoryKey === key)
  return cat ? cat.categoryName : key
}

// 添加接口相关
const addVisible = ref(false)
const addFormRef = ref(null)
const addForm = reactive({
  category: 'spot',
  method: 'POST',
  path: '',
  summary: '',
  tags: '',
  requestSchemaText: '',
  responseSchemaText: ''
})

const addRules = {
  method: [{ required: true, message: '请选择请求方法', trigger: 'change' }],
  path: [{ required: true, message: '请输入接口路径', trigger: 'blur' }]
}

const completionRate = computed(() => {
  if (statistics.value.total === 0) return 0
  return (statistics.value.done / statistics.value.total) * 100
})

const tableHeight = ref(500)

const getMethodType = (method) => {
  const types = {
    GET: 'info',
    POST: 'success',
    PUT: 'warning',
    DELETE: 'danger',
    PATCH: 'info'
  }
  return types[method] || 'info'
}

const loadTagOptions = async () => {
  try {
    const params = {}
    if (activeCategory.value) {
      params.category = activeCategory.value
    }
    const data = await tagConfigApi.getAll(params)
    const list = Array.isArray(data) ? data : (data.list || [])
    tagOptions.value = list.map(item => item.tagName)
  } catch (error) {
    console.error('加载标签配置失败:', error)
    tagOptions.value = []
  }
}

const loadTagsForCategory = async (category) => {
  if (!category) return []
  try {
    const data = await tagConfigApi.getAll({ category })
    const list = Array.isArray(data) ? data : (data.list || [])
    return list.map(item => item.tagName)
  } catch (error) {
    console.error('加载分类标签失败:', error)
    return []
  }
}

const handleAddCategoryChange = async (val) => {
  addForm.tags = ''
  addTagOptions.value = await loadTagsForCategory(val)
}

const handleEditCategoryChange = async (val) => {
  editForm.value.tags = ''
  editTagOptions.value = await loadTagsForCategory(val)
}

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      ...searchForm
    }
    
    if (activeCategory.value) {
      params.category = activeCategory.value
    }
    
    const res = await request.get('/api-interfaces', { params })
    
    tableData.value = res.list || []
    pagination.total = res.total || 0
    
    loadStatistics()
  } catch (error) {
    ElMessage.error('加载数据失败：' + error.message)
  } finally {
    loading.value = false
  }
}

const loadStatistics = async () => {
  try {
    const params = {}
    if (activeCategory.value) {
      params.category = activeCategory.value
    }
    const res = await request.get('/api-interfaces/statistics', { params })
    statistics.value = {
      total: res.total || 0,
      pending: res.pending || 0,
      done: res.done || 0
    }
  } catch (error) {
    console.error('加载统计信息失败:', error)
  }
}

const handleCategoryChange = async () => {
  searchForm.tags = ''
  pagination.page = 1
  await loadTagOptions()
  loadData()
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleSizeChange = () => {
  pagination.page = 1
  loadData()
}

const handleCurrentChange = () => {
  loadData()
}

const handleRefresh = () => {
  searchForm.path = ''
  searchForm.method = ''
  searchForm.tags = ''
  searchForm.status = ''
  pagination.page = 1
  loadData()
}

const handleAdd = () => {
  addVisible.value = true
  const defaultCategory = activeCategory.value || 'spot'
  Object.assign(addForm, {
    category: defaultCategory,
    method: 'POST',
    path: '',
    summary: '',
    tags: '',
    requestSchemaText: '',
    responseSchemaText: ''
  })
  loadTagsForCategory(defaultCategory).then(tags => {
    addTagOptions.value = tags
  })
  if (addFormRef.value) {
    addFormRef.value.clearValidate()
  }
}

const handleSaveAdd = async () => {
  if (!addFormRef.value) return
  
  await addFormRef.value.validate(async (valid) => {
    if (valid) {
      let requestSchema = null
      let responseSchema = null
      
      try {
        if (addForm.requestSchemaText) {
          requestSchema = JSON.parse(addForm.requestSchemaText)
        }
      } catch (error) {
        ElMessage.error('请求格式错误，请输入有效的 JSON：' + error.message)
        return
      }
      
      try {
        if (addForm.responseSchemaText) {
          responseSchema = JSON.parse(addForm.responseSchemaText)
        }
      } catch (error) {
        ElMessage.error('响应格式错误，请输入有效的 JSON：' + error.message)
        return
      }
      
      saving.value = true
      try {
        await request.post('/api-interfaces', {
          method: addForm.method,
          path: addForm.path,
          summary: addForm.summary,
          tags: addForm.tags || null,
          category: addForm.category,
          requestSchema,
          responseSchema
        })
        ElMessage.success('添加成功')
        addVisible.value = false
        loadData()
      } catch (error) {
        ElMessage.error('添加失败：' + error.message)
      } finally {
        saving.value = false
      }
    }
  })
}

const handleViewDetail = (row) => {
  currentInterface.value = row
  detailVisible.value = true
}

const handleEdit = (row) => {
  editForm.value = {
    id: row.id,
    path: row.path,
    method: row.method,
    summary: row.summary || '',
    tags: row.tags || '',
    category: row.category || '',
    requestSchemaText: row.requestSchema ? JSON.stringify(row.requestSchema, null, 2) : '',
    responseSchemaText: row.responseSchema ? JSON.stringify(row.responseSchema, null, 2) : ''
  }
  loadTagsForCategory(row.category || '').then(tags => {
    editTagOptions.value = tags
  })
  editVisible.value = true
}

const handleSaveEdit = async () => {
  if (!editFormRef.value) return
  
  await editFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    let requestSchema = null
    let responseSchema = null
    
    try {
      if (editForm.value.requestSchemaText) {
        requestSchema = JSON.parse(editForm.value.requestSchemaText)
      }
    } catch (error) {
      ElMessage.error('请求格式错误，请输入有效的 JSON：' + error.message)
      return
    }
    
    try {
      if (editForm.value.responseSchemaText) {
        responseSchema = JSON.parse(editForm.value.responseSchemaText)
      }
    } catch (error) {
      ElMessage.error('响应格式错误，请输入有效的 JSON：' + error.message)
      return
    }
    
    saving.value = true
    try {
      await request.put(`/api-interfaces/${editForm.value.id}`, {
        path: editForm.value.path,
        method: editForm.value.method,
        summary: editForm.value.summary,
        tags: editForm.value.tags || null,
        category: editForm.value.category,
        requestSchema,
        responseSchema
      })
      ElMessage.success('保存成功')
      editVisible.value = false
      loadData()
    } catch (error) {
      ElMessage.error('保存失败：' + error.message)
    } finally {
      saving.value = false
    }
  })
}

const handleConvert = (row) => {
  currentApiId.value = row.id
  addCaseVisible.value = true
}

const handleCaseFormSuccess = ({ keepDialog }) => {
  if (!keepDialog) {
    addCaseVisible.value = false
    currentApiId.value = null
  }
  loadData()
}

const handleCaseFormClose = () => {
  currentApiId.value = null
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该接口吗？', '提示', {
      type: 'warning'
    })
    await request.delete(`/api-interfaces/${row.id}`)
    ElMessage.success('删除成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
    }
  }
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
  loadTagOptions()
  loadData()
})
</script>

<style scoped>
.api-interface-list {
  padding: 20px;
}

.search-bar {
  margin-bottom: 20px;
  display: flex;
  gap: 10px;
}

.statistics {
  margin-bottom: 20px;
  padding: 20px;
  background: #f5f7fa;
  border-radius: 4px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.json-viewer {
  background: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  font-family: 'Courier New', Courier, monospace;
  font-size: 12px;
  max-height: 400px;
  overflow: auto;
}

.no-data {
  padding: 40px;
  text-align: center;
  color: #909399;
}

.schema-editor {
  font-family: 'Courier New', Courier, monospace;
}
</style>
