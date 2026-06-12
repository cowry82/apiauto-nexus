<template>
  <div class="log-container">
    <el-card class="log-header-card">
      <div class="header-content">
        <h2>
          <el-icon><Document /></el-icon>
          日志管理
        </h2>
        <div class="header-actions">
          <el-select v-model="currentLogLevel" placeholder="日志等级" size="small" style="width: 120px">
            <el-option label="ERROR" value="ERROR" />
            <el-option label="WARN" value="WARN" />
            <el-option label="INFO" value="INFO" />
            <el-option label="DEBUG" value="DEBUG" />
            <el-option label="TRACE" value="TRACE" />
          </el-select>
          <el-button type="primary" size="small" @click="updateLogLevel">
            <el-icon><Refresh /></el-icon>
            更新等级
          </el-button>
          <el-button type="warning" size="small" @click="cleanupLogs">
            <el-icon><Delete /></el-icon>
            清理日志
          </el-button>
          <el-button type="primary" size="small" @click="loadLogFiles">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </div>
    </el-card>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="8">
        <el-card class="log-files-card">
          <template #header>
            <div class="card-header">
              <span>
                <el-icon><Folder /></el-icon>
                日志文件列表
              </span>
              <el-tag type="info">{{ logFiles.length }} 个文件</el-tag>
            </div>
          </template>
          <el-table :data="logFiles" style="width: 100%" height="600px" @row-click="viewLogFile">
            <el-table-column prop="name" label="文件名" />
            <el-table-column label="大小" width="100">
              <template #default="{ row }">
                {{ formatFileSize(row.size) }}
              </template>
            </el-table-column>
            <el-table-column label="修改时间" width="180">
              <template #default="{ row }">
                {{ formatDate(row.modifiedAt) }}
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :span="16">
        <el-card class="log-content-card">
          <template #header>
            <div class="card-header">
              <span>
                <el-icon><DocumentText /></el-icon>
                {{ currentFile ? currentFile : '日志内容' }}
              </span>
              <div class="content-actions">
                <el-input
                  v-model="searchKeyword"
                  placeholder="搜索日志..."
                  size="small"
                  clearable
                  style="width: 200px"
                  @input="searchLogs"
                >
                  <template #prefix>
                    <el-icon><Search /></el-icon>
                  </template>
                </el-input>
                <el-select v-model="filterLevel" placeholder="过滤等级" size="small" style="width: 100px" clearable @change="searchLogs">
                  <el-option label="ERROR" value="ERROR" />
                  <el-option label="WARN" value="WARN" />
                  <el-option label="INFO" value="INFO" />
                  <el-option label="DEBUG" value="DEBUG" />
                  <el-option label="TRACE" value="TRACE" />
                </el-select>
                <el-input-number v-model="logLines" :min="50" :max="1000" :step="50" size="small" style="width: 120px" @change="loadLogFileContent" />
              </div>
            </div>
          </template>
          <div v-loading="loading" class="log-content">
            <pre v-if="logContent.length > 0" class="log-text">{{ logContent.join('\n') }}</pre>
            <el-empty v-else description="暂无日志内容" />
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Document, Folder, DocumentText, Refresh, Delete, Search } from '@element-plus/icons-vue'
import { logApi } from '@/api'

const logFiles = ref([])
const currentFile = ref('')
const logContent = ref([])
const loading = ref(false)
const currentLogLevel = ref('INFO')
const searchKeyword = ref('')
const filterLevel = ref('')
const logLines = ref(100)

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

// 格式化日期
const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 加载日志文件列表
const loadLogFiles = async () => {
  try {
    const res = await logApi.getLogFiles()
    logFiles.value = res.files
  } catch (error) {
    ElMessage.error('加载日志文件列表失败：' + error.message)
  }
}

// 查看日志文件
const viewLogFile = async (row) => {
  currentFile.value = row.name
  await loadLogFileContent()
}

// 加载日志文件内容
const loadLogFileContent = async () => {
  if (!currentFile.value) return
  
  loading.value = true
  try {
    const res = await logApi.getLogFileContent(currentFile.value, {
      lines: logLines.value,
      filter: filterLevel.value || undefined
    })
    logContent.value = res.lines
  } catch (error) {
    ElMessage.error('加载日志内容失败：' + error.message)
  } finally {
    loading.value = false
  }
}

// 搜索日志
const searchLogs = async () => {
  if (!currentFile.value) return
  loading.value = true
  try {
    const res = await logApi.getLogFileContent(currentFile.value, {
      lines: logLines.value,
      filter: searchKeyword.value || filterLevel.value || undefined
    })
    logContent.value = res.lines
  } catch (error) {
    ElMessage.error('搜索日志失败：' + error.message)
  } finally {
    loading.value = false
  }
}

// 获取当前日志等级
const getLogLevel = async () => {
  try {
    const res = await logApi.getLogLevel()
    currentLogLevel.value = res.level
  } catch (error) {
    console.error('获取日志等级失败:', error)
  }
}

// 更新日志等级
const updateLogLevel = async () => {
  try {
    await logApi.setLogLevel(currentLogLevel.value)
    ElMessage.success('日志等级已更新为 ' + currentLogLevel.value)
  } catch (error) {
    ElMessage.error('更新日志等级失败：' + error.message)
  }
}

// 清理日志
const cleanupLogs = async () => {
  try {
    await ElMessageBox.confirm('确定要清理 7 天前的日志文件吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    const res = await logApi.cleanupLogs(7)
    ElMessage.success(res.message)
    await loadLogFiles()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('清理日志失败：' + error.message)
    }
  }
}

onMounted(() => {
  loadLogFiles()
  getLogLevel()
})
</script>

<style scoped>
.log-container {
  padding: 20px;
}

.log-header-card {
  margin-bottom: 20px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-content h2 {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header span {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
}

.content-actions {
  display: flex;
  gap: 10px;
}

.log-content-card {
  height: calc(100vh - 280px);
}

.log-content {
  height: calc(100vh - 380px);
  overflow: auto;
  background-color: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
}

.log-text {
  margin: 0;
  font-family: 'Courier New', monospace;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-wrap: break-word;
}
</style>
