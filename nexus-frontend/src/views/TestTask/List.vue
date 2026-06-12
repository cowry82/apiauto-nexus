<template>
  <div class="test-task-list">
    <el-card>
      <div class="search-bar">
        <el-input
          v-model="searchForm.name"
          placeholder="按任务名称搜索"
          style="width: 200px;"
          clearable
          @clear="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
        <el-button type="success" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          添加任务
        </el-button>
      </div>

      <el-table v-loading="loading" :data="tableData" style="width: 100%" border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="任务名称" min-width="150" />
        <el-table-column prop="description" label="描述" min-width="200" />
        <el-table-column prop="testCaseCount" label="用例数" width="100">
          <template #default="{ row }">
            {{ row.testCaseIds ? row.testCaseIds.length : 0 }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next"
          @change="loadData"
        />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="900px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
        <el-form-item label="任务名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入任务名称" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入描述" />
        </el-form-item>
        <el-form-item label="关联测试用例">
          <div class="test-case-selector">
            <div class="selector-header">
              <el-checkbox v-model="selectAll" @change="handleSelectAll">
                全选
              </el-checkbox>
              <el-input
                v-model="testCaseSearch"
                placeholder="搜索测试用例"
                style="width: 250px;"
                clearable
                size="small"
              />
            </div>
            <div class="selector-table">
              <el-table
                :data="filteredTestCaseList"
                style="width: 100%;"
                max-height="400"
                border
                size="small"
              >
                <el-table-column width="55">
                  <template #default="{ row }">
                    <el-checkbox
                      :model-value="form.testCaseIds.includes(row.id)"
                      @change="(val) => handleTestCaseSelect(row.id, val)"
                    />
                  </template>
                </el-table-column>
                <el-table-column prop="name" label="用例名称" min-width="180" />
                <el-table-column prop="apiName" label="关联接口" min-width="180" />
                <el-table-column prop="method" label="方法" width="80">
                  <template #default="{ row }">
                    <el-tag :type="getMethodType(row.method)" size="small">
                      {{ row.method }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="uri" label="URI" min-width="150" />
              </el-table>
            </div>
            <div class="selector-footer">
              <span style="color: #909399;">
                已选择 {{ form.testCaseIds.length }} 个测试用例
              </span>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Plus } from '@element-plus/icons-vue'
import { testTaskApi, testCaseApi } from '@/api'

const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('添加任务')
const selectAll = ref(false)
const testCaseSearch = ref('')

const searchForm = reactive({ name: '' })
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })
const tableData = ref([])
const testCaseList = ref([])

const formRef = ref(null)
const form = reactive({
  id: null,
  name: '',
  description: '',
  testCaseIds: []
})

const rules = {
  name: [{ required: true, message: '请输入任务名称', trigger: 'blur' }]
}

const filteredTestCaseList = computed(() => {
  if (!testCaseSearch.value) {
    return testCaseList.value
  }
  const search = testCaseSearch.value.toLowerCase()
  return testCaseList.value.filter(item => 
    item.name?.toLowerCase().includes(search) ||
    item.apiName?.toLowerCase().includes(search) ||
    item.uri?.toLowerCase().includes(search)
  )
})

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

const loadData = async () => {
  loading.value = true
  try {
    const data = await testTaskApi.getAll({ 
      ...searchForm, 
      page: pagination.page, 
      pageSize: pagination.pageSize 
    })
    tableData.value = data.list || data || []
    pagination.total = data.total || (Array.isArray(data) ? data.length : 0)
  } catch (error) {
    console.error('加载失败:', error)
  } finally {
    loading.value = false
  }
}

const loadTestCaseList = async () => {
  try {
    const data = await testCaseApi.getAll({ page: 1, pageSize: 1000 })
    testCaseList.value = data.list || data || []
  } catch (error) {
    console.error('加载用例列表失败:', error)
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleAdd = () => {
  dialogTitle.value = '添加任务'
  Object.assign(form, { id: null, name: '', description: '', testCaseIds: [] })
  selectAll.value = false
  testCaseSearch.value = ''
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑任务'
  let testCaseIds = []
  try {
    testCaseIds = typeof row.testCaseIds === 'string' 
      ? JSON.parse(row.testCaseIds) 
      : (row.testCaseIds || [])
  } catch (e) {
    testCaseIds = []
  }
  Object.assign(form, { 
    id: row.id, 
    name: row.name, 
    description: row.description, 
    testCaseIds: testCaseIds
  })
  updateSelectAllState()
  testCaseSearch.value = ''
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该任务吗？', '提示', { type: 'warning' })
    await testTaskApi.delete(row.id)
    ElMessage.success('删除成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') console.error('删除失败:', error)
  }
}

const handleTestCaseSelect = (id, checked) => {
  if (checked) {
    if (!form.testCaseIds.includes(id)) {
      form.testCaseIds.push(id)
    }
  } else {
    const index = form.testCaseIds.indexOf(id)
    if (index > -1) {
      form.testCaseIds.splice(index, 1)
    }
  }
  updateSelectAllState()
}

const handleSelectAll = (checked) => {
  if (checked) {
    form.testCaseIds = filteredTestCaseList.value.map(item => item.id)
  } else {
    form.testCaseIds = []
  }
  updateSelectAllState()
}

const updateSelectAllState = () => {
  if (filteredTestCaseList.value.length === 0) {
    selectAll.value = false
  } else {
    selectAll.value = filteredTestCaseList.value.every(item => 
      form.testCaseIds.includes(item.id)
    )
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const data = { 
          name: form.name,
          description: form.description,
          testCaseIds: form.testCaseIds
        }
        if (form.id) {
          await testTaskApi.update(form.id, data)
        } else {
          await testTaskApi.create(data)
        }
        ElMessage.success('操作成功')
        dialogVisible.value = false
        loadData()
      } catch (error) {
        ElMessage.error('操作失败：' + error.message)
      }
    }
  })
}

onMounted(() => {
  loadData()
  loadTestCaseList()
})
</script>

<style scoped>
.test-task-list {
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

.test-case-selector {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  width: 100%;
}

.selector-header {
  padding: 12px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.selector-table {
  max-height: 400px;
  overflow-y: auto;
}

.selector-footer {
  padding: 10px 12px;
  background-color: #f5f7fa;
  border-top: 1px solid #e4e7ed;
}
</style>
