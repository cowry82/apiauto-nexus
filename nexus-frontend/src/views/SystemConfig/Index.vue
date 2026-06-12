<template>
  <div class="system-config">
    <el-tabs v-model="activeTab" type="border-card">
      <!-- 环境配置 -->
      <el-tab-pane name="environment">
        <template #label>
          <span>
            <el-icon><Monitor /></el-icon>
            环境配置
          </span>
        </template>
        <div class="tab-content">
          <div class="toolbar">
            <el-button type="primary" @click="addEnv">
              <el-icon><Plus /></el-icon>
              添加环境
            </el-button>
          </div>
          <el-table 
            :data="envList" 
            style="width: 100%" 
            border 
            stripe
            :header-cell-style="{ background: '#f5f7fa', color: '#606266', fontWeight: 'bold' }"
          >
            <el-table-column label="环境名称" min-width="150" align="center">
              <template #default="{ row }">
                <el-input v-model="row.name" placeholder="环境名称" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="服务器地址" min-width="250" align="center">
              <template #default="{ row }">
                <el-input v-model="row.baseUrl" placeholder="http://localhost:8080" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="WebSocket URL" min-width="300" align="center">
              <template #default="{ row }">
                <el-input v-model="row.wsUrl" placeholder="wss://stream.test-bit.net/endpoint?format=JSON" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="交易所信息 URL" min-width="300" align="center">
              <template #default="{ row }">
                <el-input v-model="row.exchangeInfoUrl" placeholder="https://api.test-bit.net/asset/public/v1/exchange/info" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="签名方式" width="150" align="center">
              <template #default="{ row }">
                <el-select v-model="row.signType" placeholder="选择签名方式" size="small" style="width: 100%">
                  <el-option label="OpenAPI" value="openapi" />
                  <el-option label="Frontend" value="frontend" />
                  <el-option label="无签名" value="none" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="请求头" min-width="200" align="center">
              <template #default="{ row }">
                <el-input
                  v-model="row.headers"
                  type="textarea"
                  :rows="2"
                  placeholder='{"Content-Type": "application/json"}'
                  size="small"
                />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right" align="center">
              <template #default="{ row }">
                <el-button 
                  v-if="row.id" 
                  type="primary" 
                  size="small" 
                  @click="editEnv(row)"
                >
                  保存
                </el-button>
                <el-button 
                  v-else 
                  type="success" 
                  size="small" 
                  @click="createEnv(row)"
                >
                  新增
                </el-button>
                <el-button type="danger" size="small" @click="removeEnv(row)">删除</el-button>
              </template>
              </el-table-column>
            </el-table>
          </div>
        </el-tab-pane>

      <!-- 签名管理 -->
      <el-tab-pane name="signer">
        <template #label>
          <span>
            <el-icon><Key /></el-icon>
            签名管理
          </span>
        </template>
        <div class="tab-content">
          <div class="toolbar">
            <el-button type="primary" @click="addSigner">
              <el-icon><Plus /></el-icon>
              添加签名配置
            </el-button>
          </div>
          <el-table 
            :data="signerList" 
            style="width: 100%" 
            border 
            stripe
            :header-cell-style="{ background: '#f5f7fa', color: '#606266', fontWeight: 'bold' }"
          >
            <el-table-column label="配置名称" min-width="150" align="center">
              <template #default="{ row }">
                <el-input v-model="row.name" placeholder="配置名称" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="签名类型" width="150" align="center">
              <template #default="{ row }">
                <el-select v-model="row.type" placeholder="选择类型" size="small" style="width: 100%">
                  <el-option label="OpenAPI" value="openapi" />
                  <el-option label="Frontend" value="frontend" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="API Key" min-width="200" align="center">
              <template #default="{ row }">
                <el-input v-model="row.apiKey" placeholder="请输入 API Key" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="Secret Key" min-width="250" align="center">
              <template #default="{ row }">
                <el-input v-model="row.apiSecret" placeholder="请输入密钥" type="password" show-password size="small" />
              </template>
            </el-table-column>
            <el-table-column label="默认配置" width="100" align="center">
              <template #default="{ row }">
                <el-radio :model-value="row.isDefault" :label="1" @change="setDefaultSigner(row)">是</el-radio>
              </template>
            </el-table-column>
            <el-table-column label="描述" min-width="150" align="center">
              <template #default="{ row }">
                <el-input v-model="row.description" placeholder="描述说明" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right" align="center">
              <template #default="{ row }">
                <el-button 
                  v-if="row.id" 
                  type="primary" 
                  size="small" 
                  @click="editSigner(row)"
                >
                  保存
                </el-button>
                <el-button 
                  v-else 
                  type="success" 
                  size="small" 
                  @click="createSigner(row)"
                >
                  新增
                </el-button>
                <el-button type="danger" size="small" @click="removeSigner(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <!-- Lark 消息管理 -->
      <el-tab-pane name="lark">
        <template #label>
          <span>
            <el-icon><ChatDotRound /></el-icon>
            Lark 消息管理
          </span>
        </template>
        <div class="tab-content">
          <div class="toolbar">
            <el-button type="primary" @click="addLark">
              <el-icon><Plus /></el-icon>
              添加消息配置
            </el-button>
          </div>
          <el-table 
            :data="larkList" 
            style="width: 100%" 
            border 
            stripe
            :header-cell-style="{ background: '#f5f7fa', color: '#606266', fontWeight: 'bold' }"
          >
            <el-table-column label="配置名称" min-width="150" align="center">
              <template #default="{ row }">
                <el-input v-model="row.name" placeholder="配置名称" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="Webhook 地址" min-width="400" align="center">
              <template #default="{ row }">
                <el-input
                  v-model="row.webhookUrl"
                  placeholder="请输入飞书 Webhook 地址"
                  type="textarea"
                  :rows="2"
                  size="small"
                />
              </template>
            </el-table-column>
            <el-table-column label="启用" width="80" align="center">
              <template #default="{ row }">
                <el-switch v-model="row.enabled" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="描述" min-width="200" align="center">
              <template #default="{ row }">
                <el-input v-model="row.description" placeholder="描述说明" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right" align="center">
              <template #default="{ row }">
                <el-button 
                  v-if="row.id" 
                  type="primary" 
                  size="small" 
                  @click="updateLark(row)"
                >
                  保存
                </el-button>
                <el-button 
                  v-else 
                  type="success" 
                  size="small" 
                  @click="createLark(row)"
                >
                  新增
                </el-button>
                <el-button type="warning" size="small" @click="testLark(row)">测试</el-button>
                <el-button type="danger" size="small" @click="removeLark(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <!-- 标签配置 -->
      <el-tab-pane name="tag">
        <template #label>
          <span>
            <el-icon><CollectionTag /></el-icon>
            标签配置
          </span>
        </template>
        <div class="tab-content">
          <div class="toolbar">
            <el-button type="primary" @click="addTagConfig">
              <el-icon><Plus /></el-icon>
              添加标签
            </el-button>
          </div>
          <el-table 
            :data="tagConfigList" 
            style="width: 100%" 
            border 
            stripe
            :header-cell-style="{ background: '#f5f7fa', color: '#606266', fontWeight: 'bold' }"
          >
            <el-table-column label="所属分类" width="150" align="center">
              <template #default="{ row }">
                <el-select v-model="row.category" placeholder="选择分类" size="small" style="width: 100%">
                  <el-option
                    v-for="cat in categoryList"
                    :key="cat.categoryKey"
                    :label="cat.categoryName"
                    :value="cat.categoryKey"
                  />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="标签名称" min-width="200" align="center">
              <template #default="{ row }">
                <el-input v-model="row.tagName" placeholder="标签名称" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="排序" width="100" align="center">
              <template #default="{ row }">
                <el-input-number v-model="row.sortOrder" :min="0" size="small" style="width: 80px;" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right" align="center">
              <template #default="{ row }">
                <el-button 
                  v-if="row.id" 
                  type="primary" 
                  size="small" 
                  @click="updateTagConfig(row)"
                >
                  保存
                </el-button>
                <el-button 
                  v-else 
                  type="success" 
                  size="small" 
                  @click="createTagConfig(row)"
                >
                  新增
                </el-button>
                <el-button type="danger" size="small" @click="removeTagConfig(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <!-- 分类配置 -->
      <el-tab-pane name="category">
        <template #label>
          <span>
            <el-icon><Tickets /></el-icon>
            分类配置
          </span>
        </template>
        <div class="tab-content">
          <div class="toolbar">
            <el-button type="primary" @click="addCategoryConfig">
              <el-icon><Plus /></el-icon>
              添加分类
            </el-button>
          </div>
          <el-table 
            :data="categoryConfigList" 
            style="width: 100%" 
            border 
            stripe
            :header-cell-style="{ background: '#f5f7fa', color: '#606266', fontWeight: 'bold' }"
          >
            <el-table-column label="分类标识" width="150" align="center">
              <template #default="{ row }">
                <el-input v-model="row.categoryKey" placeholder="如 spot" size="small" :disabled="!!row.id" />
              </template>
            </el-table-column>
            <el-table-column label="分类名称" min-width="200" align="center">
              <template #default="{ row }">
                <el-input v-model="row.categoryName" placeholder="如 现货" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="排序" width="100" align="center">
              <template #default="{ row }">
                <el-input-number v-model="row.sortOrder" :min="0" size="small" style="width: 80px;" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right" align="center">
              <template #default="{ row }">
                <el-button 
                  v-if="row.id" 
                  type="primary" 
                  size="small" 
                  @click="updateCategoryConfig(row)"
                >
                  保存
                </el-button>
                <el-button 
                  v-else 
                  type="success" 
                  size="small" 
                  @click="createCategoryConfig(row)"
                >
                  新增
                </el-button>
                <el-button type="danger" size="small" @click="removeCategoryConfig(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Monitor, Key, ChatDotRound, CollectionTag, Tickets } from '@element-plus/icons-vue'
import { environmentApi, signerConfigApi, larkConfigApi, tagConfigApi, categoryConfigApi } from '@/api'

const activeTab = ref('environment')

// 环境配置
const envList = ref([])

// 签名配置
const signerList = ref([])

// Lark 配置
const larkList = ref([])

// 标签配置
const tagConfigList = ref([])

// 分类配置
const categoryConfigList = ref([])
const categoryList = ref([])

// ==================== 环境配置方法 ====================
const addEnv = () => {
  envList.value.push({ 
    name: '', 
    baseUrl: '', 
    wsUrl: '', 
    exchangeInfoUrl: '', 
    signType: 'openapi',
    headers: '{}' 
  })
}

const removeEnv = async (row) => {
  try {
    const index = envList.value.findIndex(item => item.id === row.id)
    if (row.id && index > -1) {
      await ElMessageBox.confirm('确定要删除该环境配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await environmentApi.delete(row.id)
      ElMessage.success('删除成功')
      envList.value.splice(index, 1)
    } else if (index > -1) {
      // 新增但未保存的记录
      await ElMessageBox.confirm('确定要删除该配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      envList.value.splice(index, 1)
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败：' + error.message)
    }
  }
}

const editEnv = async (row) => {
  try {
    if (!row.name || !row.baseUrl) {
      ElMessage.error('请填写完整配置信息')
      return
    }
    await environmentApi.update(row.id, row)
    ElMessage.success('更新成功')
    await loadEnvironments()
  } catch (error) {
    ElMessage.error('更新失败：' + error.message)
  }
}

const createEnv = async (row) => {
  try {
    if (!row.name || !row.baseUrl) {
      ElMessage.error('请填写完整配置信息')
      return
    }
    const newConfig = await environmentApi.create(row)
    ElMessage.success('创建成功')
    row.id = newConfig.id
    await loadEnvironments()
  } catch (error) {
    ElMessage.error('创建失败：' + error.message)
  }
}

// ==================== 签名配置方法 ====================
const addSigner = () => {
  signerList.value.push({ 
    name: '', 
    type: 'openapi', 
    apiKey: '', 
    apiSecret: '',
    description: '',
    isDefault: 0 
  })
}

const setDefaultSigner = (row) => {
  signerList.value.forEach(item => {
    if (item.type === row.type) {
      item.isDefault = (item === row) ? 1 : 0
    }
  })
}

const editSigner = async (row) => {
  try {
    await signerConfigApi.update(row.id, row)
    ElMessage.success('更新成功')
    await loadSignerConfigs()
  } catch (error) {
    ElMessage.error('更新失败：' + error.message)
  }
}

const createSigner = async (row) => {
  try {
    if (!row.name || !row.apiKey || !row.apiSecret) {
      ElMessage.error('请填写完整配置信息')
      return
    }
    const newConfig = await signerConfigApi.create(row)
    ElMessage.success('创建成功')
    row.id = newConfig.id
    await loadSignerConfigs()
  } catch (error) {
    ElMessage.error('创建失败：' + error.message)
  }
}

const removeSigner = async (row) => {
  try {
    const index = signerList.value.findIndex(item => item.id === row.id)
    if (row.id && index > -1) {
      await ElMessageBox.confirm('确定要删除该签名配置吗？删除后可能影响相关功能的使用。', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await signerConfigApi.delete(row.id)
      ElMessage.success('删除成功')
      signerList.value.splice(index, 1)
    } else if (index > -1) {
      // 新增但未保存的记录
      await ElMessageBox.confirm('确定要删除该配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      signerList.value.splice(index, 1)
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败：' + error.message)
    }
  }
}

// ==================== Lark 配置方法 ====================
const addLark = () => {
  larkList.value.push({ 
    name: '', 
    webhookUrl: '', 
    enabled: 1,
    description: '' 
  })
}

const testLark = async (row) => {
  try {
    if (!row.webhookUrl) {
      ElMessage.warning('请先填写 Webhook 地址')
      return
    }
    await larkConfigApi.testWebhook({
      webhook_url: row.webhookUrl
    })
    ElMessage.success('测试消息发送成功')
  } catch (error) {
    ElMessage.error('测试失败：' + error.message)
  }
}

const updateLark = async (row) => {
  try {
    if (!row.name || !row.webhookUrl) {
      ElMessage.error('请填写完整配置信息')
      return
    }
    await larkConfigApi.update(row.id, row)
    ElMessage.success('更新成功')
    await loadLarkConfigs()
  } catch (error) {
    ElMessage.error('更新失败：' + error.message)
  }
}

const createLark = async (row) => {
  try {
    if (!row.name || !row.webhookUrl) {
      ElMessage.error('请填写完整配置信息')
      return
    }
    const newConfig = await larkConfigApi.create(row)
    ElMessage.success('创建成功')
    row.id = newConfig.id
    await loadLarkConfigs()
  } catch (error) {
    ElMessage.error('创建失败：' + error.message)
  }
}

const removeLark = async (row) => {
  try {
    const index = larkList.value.findIndex(item => item.id === row.id)
    if (row.id && index > -1) {
      await ElMessageBox.confirm('确定要删除该 Lark 消息配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await larkConfigApi.delete(row.id)
      ElMessage.success('删除成功')
      larkList.value.splice(index, 1)
    } else if (index > -1) {
      // 新增但未保存的记录
      await ElMessageBox.confirm('确定要删除该配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      larkList.value.splice(index, 1)
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败：' + error.message)
    }
  }
}

// ==================== 标签配置方法 ====================
const addTagConfig = () => {
  tagConfigList.value.push({
    category: 'spot',
    tagName: '',
    sortOrder: 0
  })
}

const createTagConfig = async (row) => {
  try {
    if (!row.category || !row.tagName) {
      ElMessage.error('请填写完整标签信息')
      return
    }
    const newConfig = await tagConfigApi.create(row)
    ElMessage.success('创建成功')
    row.id = newConfig.id
    await loadTagConfigs()
  } catch (error) {
    ElMessage.error('创建失败：' + error.message)
  }
}

const updateTagConfig = async (row) => {
  try {
    if (!row.category || !row.tagName) {
      ElMessage.error('请填写完整标签信息')
      return
    }
    await tagConfigApi.update(row.id, row)
    ElMessage.success('更新成功')
    await loadTagConfigs()
  } catch (error) {
    ElMessage.error('更新失败：' + error.message)
  }
}

const removeTagConfig = async (row) => {
  try {
    const index = tagConfigList.value.findIndex(item => item.id === row.id)
    if (row.id && index > -1) {
      await ElMessageBox.confirm('确定要删除该标签配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await tagConfigApi.delete(row.id)
      ElMessage.success('删除成功')
      tagConfigList.value.splice(index, 1)
    } else if (index > -1) {
      await ElMessageBox.confirm('确定要删除该配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      tagConfigList.value.splice(index, 1)
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败：' + error.message)
    }
  }
}

// ==================== 分类配置方法 ====================
const addCategoryConfig = () => {
  categoryConfigList.value.push({
    categoryKey: '',
    categoryName: '',
    sortOrder: 0
  })
}

const createCategoryConfig = async (row) => {
  try {
    if (!row.categoryKey || !row.categoryName) {
      ElMessage.error('请填写完整分类信息')
      return
    }
    const newConfig = await categoryConfigApi.create(row)
    ElMessage.success('创建成功')
    row.id = newConfig.id
    await loadCategoryConfigs()
  } catch (error) {
    ElMessage.error('创建失败：' + error.message)
  }
}

const updateCategoryConfig = async (row) => {
  try {
    if (!row.categoryKey || !row.categoryName) {
      ElMessage.error('请填写完整分类信息')
      return
    }
    await categoryConfigApi.update(row.id, row)
    ElMessage.success('更新成功')
    await loadCategoryConfigs()
  } catch (error) {
    ElMessage.error('更新失败：' + error.message)
  }
}

const removeCategoryConfig = async (row) => {
  try {
    const index = categoryConfigList.value.findIndex(item => item.id === row.id)
    if (row.id && index > -1) {
      await ElMessageBox.confirm('确定要删除该分类配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await categoryConfigApi.delete(row.id)
      ElMessage.success('删除成功')
      categoryConfigList.value.splice(index, 1)
      await loadCategoryConfigs()
    } else if (index > -1) {
      await ElMessageBox.confirm('确定要删除该配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      categoryConfigList.value.splice(index, 1)
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败：' + error.message)
    }
  }
}

// ==================== 加载数据 ====================
const loadEnvironments = async () => {
  try {
    const data = await environmentApi.getAll({ pageSize: 100 })
    envList.value = (data.list || data || []).map(item => ({
      ...item,
      signType: item.signType || 'openapi',
      wsUrl: item.wsUrl || '',
      exchangeInfoUrl: item.exchangeInfoUrl || '',
      headers: item.headers || '{}'
    }))
  } catch (error) {
    console.error('加载环境配置失败:', error)
  }
}

const loadSignerConfigs = async () => {
  try {
    const data = await signerConfigApi.getAll({ pageSize: 100 })
    signerList.value = data.list || data || []
  } catch (error) {
    console.error('加载签名配置失败:', error)
  }
}

const loadLarkConfigs = async () => {
  try {
    const data = await larkConfigApi.getAll({ pageSize: 100 })
    larkList.value = (data.list || data || []).map(item => ({
      ...item,
      enabled: Boolean(item.enabled)
    }))
  } catch (error) {
    console.error('加载 Lark 配置失败:', error)
  }
}

const loadTagConfigs = async () => {
  try {
    const data = await tagConfigApi.getAll()
    tagConfigList.value = data || []
  } catch (error) {
    console.error('加载标签配置失败:', error)
  }
}

const loadCategoryConfigs = async () => {
  try {
    const data = await categoryConfigApi.getAll()
    categoryConfigList.value = data || []
    categoryList.value = data || []
  } catch (error) {
    console.error('加载分类配置失败:', error)
  }
}

onMounted(() => {
  loadEnvironments()
  loadSignerConfigs()
  loadLarkConfigs()
  loadTagConfigs()
  loadCategoryConfigs()
})
</script>

<style scoped>
.system-config {
  padding: 20px;
  background-color: #f0f2f5;
  min-height: calc(100vh - 84px);
}

:deep(.el-tabs) {
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

:deep(.el-tabs__content) {
  padding: 20px;
}

.tab-content {
  min-height: 400px;
}

.toolbar {
  margin-bottom: 20px;
  display: flex;
  justify-content: flex-start;
  align-items: center;
}

.form-actions {
  margin-top: 20px;
  text-align: right;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}

:deep(.el-table) {
  font-size: 13px;
}

:deep(.el-table th) {
  font-size: 14px;
}

/* 文本框样式优化 - 无边框设计 */
:deep(.el-input__inner) {
  border: none;
  background: transparent;
  padding: 8px 12px;
  transition: all 0.3s;
  border-radius: 4px;
}

:deep(.el-input__inner:hover) {
  background-color: #f5f7fa;
}

:deep(.el-input__inner:focus) {
  background-color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

:deep(.el-textarea__inner) {
  border: none;
  background: transparent;
  padding: 8px 12px;
  transition: all 0.3s;
  border-radius: 4px;
  resize: vertical;
}

:deep(.el-textarea__inner:hover) {
  background-color: #f5f7fa;
}

:deep(.el-textarea__inner:focus) {
  background-color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

/* 表格单元格内输入框优化 */
:deep(.el-table .cell .el-input) {
  width: 100%;
}

:deep(.el-table .cell .el-textarea) {
  width: 100%;
}

/* 表格行悬停时显示输入框背景 */
:deep(.el-table--enable-row-hover .el-table__body tr:hover > td .el-input__inner) {
  background-color: #fff;
}

:deep(.el-table--enable-row-hover .el-table__body tr:hover > td .el-textarea__inner) {
  background-color: #fff;
}

/* 下拉框样式优化 */
:deep(.el-select) {
  width: 100%;
}

:deep(.el-select .el-input__inner) {
  border: none;
  background: transparent;
  cursor: pointer;
}

:deep(.el-select .el-input__inner:hover) {
  background-color: #f5f7fa;
}

:deep(.el-select-dropdown__item) {
  font-size: 13px;
  padding: 8px 16px;
}

:deep(.el-select-dropdown__item.hover) {
  background-color: #f5f7fa;
}

:deep(.el-select-dropdown__item.selected) {
  color: #409EFF;
  font-weight: bold;
}

/* 单选框样式优化 */
:deep(.el-radio) {
  font-size: 13px;
  cursor: pointer;
}

:deep(.el-radio__input) {
  transform: scale(0.9);
}

/* Switch 开关样式优化 */
:deep(.el-switch) {
  transform: scale(0.9);
  cursor: pointer;
}

:deep(.el-switch.is-checked) {
  --el-switch-on-color: #67C23A;
}

/* 按钮样式优化 - 扁平化设计 */
:deep(.el-button) {
  border-radius: 4px;
  font-weight: 500;
  transition: all 0.3s;
}

:deep(.el-button--primary) {
  background-color: #409EFF;
  border: none;
}

:deep(.el-button--primary:hover) {
  background-color: #66b1ff;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.3);
}

:deep(.el-button--success) {
  background-color: #67C23A;
  border: none;
}

:deep(.el-button--success:hover) {
  background-color: #85ce61;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(103, 194, 58, 0.3);
}

:deep(.el-button--warning) {
  background-color: #E6A23C;
  border: none;
}

:deep(.el-button--warning:hover) {
  background-color: #ebb563;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(230, 162, 60, 0.3);
}

:deep(.el-button--danger) {
  background-color: #F56C6C;
  border: none;
}

:deep(.el-button--danger:hover) {
  background-color: #f78989;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(245, 108, 108, 0.3);
}

:deep(.el-button--default) {
  border: 1px solid #dcdfe6;
}

:deep(.el-button--default:hover) {
  background-color: #f5f7fa;
  border-color: #c0c4cc;
}

/* 确认对话框样式 */
:deep(.el-message-box) {
  border: none;
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
}

:deep(.el-message-box__header) {
  padding: 24px 24px 16px;
  border-bottom: none;
}

:deep(.el-message-box__title) {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

:deep(.el-message-box__content) {
  padding: 16px 24px 24px;
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
}

:deep(.el-message-box__btns) {
  padding: 0 24px 24px;
}

:deep(.el-message-box__confirm-btn) {
  background-color: #409EFF !important;
}

:deep(.el-message-box__confirm-btn:hover) {
  background-color: #66b1ff !important;
}
</style>
