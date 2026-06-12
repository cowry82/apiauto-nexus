<template>
  <div class="test-plan-list">
    <el-card>
      <div class="search-bar">
        <el-input
          v-model="searchForm.name"
          placeholder="按计划名称搜索"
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
          添加计划
        </el-button>
      </div>

      <el-table v-loading="loading" :data="tableData" style="width: 100%" border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="计划名称" min-width="150" />
        <el-table-column label="测试环境" width="150">
          <template #default="{ row }">
            <span v-if="row.Environment">{{ row.Environment.name }}</span>
            <span v-else style="color: #909399;">-</span>
          </template>
        </el-table-column>
        <el-table-column label="验签方式" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.SignerConfig" :type="row.SignerConfig.type === 'openapi' ? 'warning' : 'primary'" size="small">
              {{ row.SignerConfig.name }}
            </el-tag>
            <span v-else style="color: #909399;">-</span>
          </template>
        </el-table-column>
        <el-table-column label="Lark 消息" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.LarkConfig" :type="row.LarkConfig.enabled ? 'success' : 'info'" size="small">
              {{ row.LarkConfig.name }}
            </el-tag>
            <span v-else style="color: #909399;">-</span>
          </template>
        </el-table-column>
        <el-table-column label="关联测试任务" min-width="200">
          <template #default="{ row }">
            <div v-if="row.testTaskNames && row.testTaskNames.length > 0">
              <el-tag
                v-for="(taskName, index) in row.testTaskNames"
                :key="index"
                size="small"
                style="margin-right: 5px; margin-bottom: 5px;"
              >
                {{ taskName }}
              </el-tag>
            </div>
            <span v-else style="color: #909399;">暂无关联任务</span>
          </template>
        </el-table-column>
        <el-table-column prop="cronExpression" label="执行周期" width="150" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="success" size="small" @click="handleExecute(row)">执行</el-button>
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="700px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
        <el-form-item label="计划名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入计划名称" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            placeholder="请输入描述"
          />
        </el-form-item>
        <el-form-item label="关联测试任务" prop="testTaskIds">
          <el-select
            v-model="form.testTaskIds"
            multiple
            filterable
            placeholder="选择测试任务"
            style="width: 100%;"
          >
            <el-option
              v-for="item in testTaskList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="测试环境" prop="environmentId">
          <el-select
            v-model="form.environmentId"
            filterable
            placeholder="选择测试环境"
            style="width: 100%;"
            clearable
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
        <el-form-item label="验签方式" prop="signerConfigId">
          <el-select
            v-model="form.signerConfigId"
            filterable
            placeholder="选择验签方式"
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
        <el-form-item label="Lark 消息" prop="larkConfigId">
          <el-select
            v-model="form.larkConfigId"
            filterable
            placeholder="选择 Lark 消息配置"
            style="width: 100%;"
            clearable
          >
            <el-option
              v-for="item in larkList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            >
              <span style="float: left">{{ item.name }}</span>
              <el-tag
                :type="item.enabled ? 'success' : 'info'"
                size="small"
                style="float: right; margin-right: 10px;"
              >
                {{ item.enabled ? '启用' : '禁用' }}
              </el-tag>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="执行周期" prop="cronExpression">
          <el-input v-model="form.cronExpression" placeholder="0 0 2 * * ? (每天 2 点执行)" />
          <div style="font-size: 12px; color: #909399; margin-top: 5px;">
            Cron 表达式格式：秒 分 时 日 月 周
          </div>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.active" active-text="启用" inactive-text="禁用" />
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
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Plus } from '@element-plus/icons-vue'
import { testPlanApi, testTaskApi, environmentApi, signerConfigApi, larkConfigApi } from '@/api'

const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('添加计划')

const searchForm = reactive({ name: '' })
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })
const tableData = ref([])
const testTaskList = ref([])
const environmentList = ref([])
const signerList = ref([])
const larkList = ref([])

const formRef = ref(null)
const form = reactive({
  id: null,
  name: '',
  description: '',
  testTaskIds: [],
  environmentId: null,
  signerConfigId: null,
  larkConfigId: null,
  cronExpression: '',
  active: true
})

const rules = {
  name: [{ required: true, message: '请输入计划名称', trigger: 'blur' }]
}

const loadData = async () => {
  loading.value = true
  try {
    const data = await testPlanApi.getAll({ 
      ...searchForm, 
      page: pagination.page, 
      pageSize: pagination.pageSize 
    })
    tableData.value = data.list || data || []
    pagination.total = data.total || (Array.isArray(data) ? data.length : 0)
    
    // 为每个测试计划加载关联的测试任务名称
    await loadTestTaskNamesForPlans(tableData.value)
  } catch (error) {
    console.error('加载失败:', error)
  } finally {
    loading.value = false
  }
}

const loadTestTaskNamesForPlans = async (plans) => {
  try {
    // 获取所有测试任务
    const allTasksData = await testTaskApi.getAll({ page: 1, pageSize: 1000 })
    const allTasks = allTasksData.list || allTasksData || []
    
    // 为每个计划添加测试任务名称
    plans.forEach(plan => {
      const taskIds = Array.isArray(plan.testTaskIds) ? plan.testTaskIds : []
      plan.testTaskNames = taskIds
        .map(id => {
          const task = allTasks.find(t => t.id === id)
          return task ? task.name : null
        })
        .filter(name => name !== null)
    })
  } catch (error) {
    console.error('加载测试任务名称失败:', error)
  }
}

const loadTestTaskList = async () => {
  try {
    const data = await testTaskApi.getAll({ page: 1, pageSize: 100 })
    testTaskList.value = data.list || data || []
  } catch (error) {
    console.error('加载测试任务列表失败:', error)
  }
}

const loadEnvironmentList = async () => {
  try {
    const data = await environmentApi.getAll({ pageSize: 100 })
    environmentList.value = data.list || data || []
  } catch (error) {
    console.error('加载环境配置列表失败:', error)
  }
}

const loadSignerList = async () => {
  try {
    const data = await signerConfigApi.getAll({ pageSize: 100 })
    signerList.value = data.list || data || []
  } catch (error) {
    console.error('加载签名配置列表失败:', error)
  }
}

const loadLarkList = async () => {
  try {
    const data = await larkConfigApi.getAll({ pageSize: 100 })
    larkList.value = data.list || data || []
  } catch (error) {
    console.error('加载 Lark 配置列表失败:', error)
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleAdd = () => {
  dialogTitle.value = '添加计划'
  Object.assign(form, { 
    id: null, 
    name: '', 
    description: '', 
    testTaskIds: [], 
    environmentId: null,
    signerConfigId: null,
    larkConfigId: null,
    cronExpression: '', 
    active: true 
  })
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑计划'
  let testTaskIds = []
  try {
    testTaskIds = typeof row.testTaskIds === 'string' 
      ? JSON.parse(row.testTaskIds) 
      : (row.testTaskIds || [])
  } catch (e) {
    testTaskIds = []
  }
  Object.assign(form, { 
    id: row.id, 
    name: row.name, 
    description: row.description, 
    testTaskIds: testTaskIds,
    environmentId: row.environmentId || null,
    signerConfigId: row.signerConfigId || null,
    larkConfigId: row.larkConfigId || null,
    cronExpression: row.cronExpression,
    active: row.status === 'active'
  })
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该计划吗？', '提示', { type: 'warning' })
    await testPlanApi.delete(row.id)
    ElMessage.success('删除成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') console.error('删除失败:', error)
  }
}

const handleExecute = async (row) => {
  try {
    await testPlanApi.execute(row.id)
    ElMessage.success('执行成功')
  } catch (error) {
    ElMessage.error('执行失败：' + error.message)
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const data = { 
          ...form, 
          status: form.active ? 'active' : 'inactive' 
        }
        if (form.id) {
          await testPlanApi.update(form.id, data)
        } else {
          await testPlanApi.create(data)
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
  loadTestTaskList()
  loadEnvironmentList()
  loadSignerList()
  loadLarkList()
})
</script>

<style scoped>
.test-plan-list {
  padding: 20px;
}

.search-bar {
  margin-bottom: 20px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
