<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="950px"
    :close-on-click-modal="false"
    @close="handleDialogClose"
    class="test-case-dialog"
  >
    <el-form
      ref="testCaseFormRef"
      :model="testCaseForm"
      :rules="testCaseRules"
    >
      <!-- 基本信息 -->
      <div class="form-section">
        <div class="form-section-title">
          <el-icon><Document /></el-icon>
          基本信息
        </div>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="关联接口" prop="apiId" :label-width="100">
              <el-select
                v-model="testCaseForm.apiId"
                placeholder="选择关联接口"
                filterable
                style="width: 100%;"
                :disabled="!!testCaseForm.id"
                @change="handleApiChange"
              >
                <el-option
                  v-for="item in apiList"
                  :key="item.id"
                  :label="item.summary || `${item.method} ${item.path}`"
                  :value="item.id"
                >
                  <span style="float: left">{{ item.summary || `${item.method} ${item.path}` }}</span>
                  <span style="float: right; color: #8492a6; font-size: 13px">
                    {{ item.path }}
                  </span>
                </el-option>
              </el-select>
            </el-form-item>
          </el-col>

          <el-col :span="12">
            <el-form-item label="用例名称" prop="name" :label-width="100">
              <el-input v-model="testCaseForm.name" placeholder="请输入用例名称" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="6">
            <el-form-item label="请求方法" prop="method" :label-width="100">
              <el-select v-model="testCaseForm.method" placeholder="选择方法" style="width: 100%;" :disabled="disableMethodSelect">
                <el-option label="GET" value="GET" />
                <el-option label="POST" value="POST" />
                <el-option label="PUT" value="PUT" />
                <el-option label="DELETE" value="DELETE" />
                <el-option label="PATCH" value="PATCH" />
              </el-select>
            </el-form-item>
          </el-col>

          <el-col :span="18">
            <el-form-item label="URI" prop="uri" :label-width="100">
              <el-input v-model="testCaseForm.uri" placeholder="API URI" disabled />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <!-- 请求参数 -->
      <div class="form-section">
        <div class="form-section-title">
          <el-icon><Edit /></el-icon>
          请求参数
        </div>
        <textarea
          v-model="testCaseForm.requestParams"
          rows="8"
          placeholder="请输入 JSON 格式的请求参数"
          class="json-textarea"
        />
      </div>

      <!-- 价格计算配置 -->
      <div class="form-section">
        <div class="form-section-title">
          <el-icon><Money /></el-icon>
          价格计算配置
        </div>
        <el-alert
          title="启用价格计算后，将自动从 WebSocket 获取标记价格并计算订单价格"
          type="info"
          :closable="false"
          style="margin-bottom: 16px;"
        />
        <el-form-item label="启用价格计算" :label-width="120">
          <el-switch v-model="testCaseForm.enablePriceCalc" />
        </el-form-item>
        <div v-if="testCaseForm.enablePriceCalc">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="交易对 Symbol" :label-width="120" required>
                <el-input 
                  v-model="testCaseForm.symbol" 
                  placeholder="如：BTC-USDT-M" 
                  style="width: 100%;"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="交易方向" :label-width="120" required>
                <el-select v-model="testCaseForm.side" placeholder="选择方向" style="width: 100%;">
                  <el-option label="买入 (BUY)" value="BUY" />
                  <el-option label="卖出 (SELL)" value="SELL" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
          
          <!-- 使用方式说明 -->
          <el-alert
            title="使用方式"
            type="warning"
            :closable="false"
            style="margin-top: 16px;"
          >
            <template #default>
              <div style="font-size: 13px; line-height: 1.8;">
                <p style="margin: 12px 0 8px;"><strong>方式：使用 &#123;&#123;price&#125;&#125; 变量（转换为数字）</strong></p>
                <el-code style="display: block; padding: 8px; background: #f5f7fa; border-radius: 4px; margin: 4px 0;">
                  请求参数："price":&#123;&#123;price&#125;&#125;<br/>
                  实际发送："price": 64316.7
                </el-code>
              </div>
            </template>
          </el-alert>
          
          <el-alert
            title="Symbol 格式示例：BTC-USDT-M、ETH-USDT-M"
            type="info"
            :closable="false"
            style="margin-top: 8px;"
          />
        </div>
      </div>

      <!-- 断言配置 -->
      <div class="form-section">
        <div class="form-section-title">
          <el-icon><CircleCheck /></el-icon>
          断言配置
        </div>
        <el-table :data="assertions" style="width: 100%;" border>
          <el-table-column label="断言类型" width="150">
            <template #default="{ row, $index }">
              <el-select v-model="row.type" placeholder="选择类型" size="small">
                <el-option label="状态码" value="statusCode" />
                <el-option label="JSONPath" value="jsonPath" />
                <el-option label="数据库断言" value="db_assertion" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="操作符" width="120">
            <template #default="{ row }">
              <el-select v-model="row.operator" placeholder="选择" size="small">
                <el-option label="等于" value="equals" />
                <el-option label="包含" value="contains" />
                <el-option label="不等于" value="not_equals" />
                <el-option label="不为空" value="not_empty" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="字段/路径" min-width="150">
            <template #default="{ row }">
              <el-input v-model="row.field" placeholder="字段名或 JSONPath" size="small" />
            </template>
          </el-table-column>
          <el-table-column label="期望值" min-width="150">
            <template #default="{ row }">
              <el-input v-model="row.value" placeholder="期望值" size="small" :disabled="row.operator === 'not_empty'" />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80">
            <template #default="{ $index }">
              <el-button type="danger" size="small" @click="removeAssertion($index)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-button type="primary" size="small" style="margin-top: 10px;" @click="addAssertion">
          <el-icon><Plus /></el-icon>
          添加断言
        </el-button>

        <!-- 数据库断言配置 -->
        <div v-if="showDbAssertion" class="db-assertion-section">
          <div class="section-subtitle">
            <el-icon><Setting /></el-icon>
            数据库断言详细配置
          </div>
          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item label="表名" :label-width="80">
                <el-input v-model="dbAssertion.assertionTable" placeholder="表名" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="字段" :label-width="80">
                <el-input v-model="dbAssertion.assertionField" placeholder="字段名" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="条件" :label-width="80">
                <el-input v-model="dbAssertion.assertionCondition" placeholder='{"id": 1}' />
              </el-form-item>
            </el-col>
          </el-row>
        </div>
      </div>

      <!-- 接口联动配置 -->
      <div class="form-section">
        <div class="form-section-title">
          <el-icon><Link /></el-icon>
          接口联动配置
        </div>
        <el-form-item style="margin-bottom: 16px;">
          <el-checkbox v-model="testCaseForm.enableChain" class="chain-checkbox">
            <span>启用接口联动</span>
            <span class="checkbox-tip">（从前置测试用例中提取数据填充到当前用例的请求参数）</span>
          </el-checkbox>
        </el-form-item>

        <div v-if="testCaseForm.enableChain" class="chain-config">
          <el-form-item label="前置测试用例" prop="sourceTestCaseId" :label-width="100">
            <div style="margin-bottom: 8px;">
              <small class="tip-text">找到 {{ testCaseList.length }} 个测试用例</small>
            </div>
            <el-select
              v-model="testCaseForm.sourceTestCaseId"
              placeholder="选择前置测试用例"
              filterable
              style="width: 100%;"
            >
              <el-option
                v-for="item in testCaseList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
                :disabled="item.id === testCaseForm.id"
              >
                <span style="float: left">{{ item.name }}</span>
                <span style="float: right; color: #8492a6; font-size: 12px">
                  {{ item.uri || item.path }}
                </span>
              </el-option>
            </el-select>
          </el-form-item>

          <el-form-item label="字段映射" :label-width="100">
            <el-table :data="fieldMappings" style="width: 100%;" border size="small">
              <el-table-column label="源字段 (JSONPath)" min-width="200">
                <template #default="{ row }">
                  <el-input
                    v-model="row.sourceField"
                    placeholder="例如：data.userId"
                    size="small"
                  />
                </template>
              </el-table-column>
              <el-table-column label="目标参数" min-width="150">
                <template #default="{ row }">
                  <el-input
                    v-model="row.targetParam"
                    placeholder="例如：userId"
                    size="small"
                  />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="80">
                <template #default="{ $index }">
                  <el-button type="danger" size="small" link @click="removeFieldMapping($index)">
                    删除
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
            <el-button type="primary" size="small" style="margin-top: 10px;" @click="addFieldMapping">
              <el-icon><Plus /></el-icon>
              添加映射
            </el-button>
          </el-form-item>

          <el-alert
            title="使用说明"
            type="info"
            :closable="false"
            class="usage-tips"
          >
            <ul>
              <li>在请求参数中使用 <code v-pre>{{参数名}}</code> 作为占位符,例如：<code v-pre>{{order_id}}</code></li>
              <li>源字段使用 JSONPath 语法从前置用例响应中提取数据</li>
              <li>执行时会自动用提取的数据替换占位符</li>
            </ul>
          </el-alert>
        </div>
      </div>
    </el-form>

    <!-- 调试结果 -->
    <div v-if="debugResult" class="debug-result">
      <div class="debug-info">
        <div class="debug-item">
          <span class="debug-label">响应时间:</span>
          <span class="debug-value">{{ debugResult.time }}ms</span>
        </div>
        <div class="debug-item">
          <span class="debug-label">状态码:</span>
          <el-tag :type="debugResult.status >= 200 && debugResult.status < 300 ? 'success' : 'danger'" size="small">
            {{ debugResult.status }}
          </el-tag>
        </div>
      </div>
      <div class="debug-response">
        <div class="debug-response-title">响应数据:</div>
        <pre class="debug-response-content">{{ JSON.stringify(debugResult.data, null, 2) }}</pre>
      </div>
    </div>

    <!-- 调试配置对话框 -->
    <el-dialog
      v-model="debugConfigVisible"
      title="调试配置"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form ref="debugConfigFormRef" :model="debugConfigForm" label-width="100px">
        <el-form-item label="测试环境" required>
          <el-select
            v-model="debugConfigForm.environmentId"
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
        <el-form-item label="验签方式" required>
          <el-select
            v-model="debugConfigForm.signerConfigId"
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
        <el-button @click="debugConfigVisible = false">取消</el-button>
        <el-button type="primary" @click="handleDebugConfirm" :loading="debugging">
          开始调试
        </el-button>
      </template>
    </el-dialog>

    <template #footer>
      <div class="form-footer">
        <el-checkbox v-model="keepDialog" v-if="showKeepDialog" class="keep-dialog-checkbox">
          不关闭页面，继续添加
        </el-checkbox>
        <div style="flex: 1;"></div>
        <el-button v-if="showDebug" @click="handleDebug" :loading="debugging" class="debug-btn">
          <el-icon><Lightning /></el-icon>
          调试
        </el-button>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting" class="submit-btn">
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Check, Lightning, Link, Document, Edit, CircleCheck, Setting, Money } from '@element-plus/icons-vue'
import { testCaseApi } from '@/api'
import request from '@/utils/request'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  testCase: {
    type: Object,
    default: null
  },
  preselectedApiId: {
    type: Number,
    default: null
  },
  showKeepDialog: {
    type: Boolean,
    default: true
  },
  showDebug: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['update:modelValue', 'success', 'close'])

const debugging = ref(false)
const submitting = ref(false)
const keepDialog = ref(false)
const debugResult = ref(null)
const debugConfigVisible = ref(false)
const debugConfigFormRef = ref(null)
const environmentList = ref([])
const signerList = ref([])

const debugConfigForm = reactive({
  environmentId: null,
  signerConfigId: null
})

const dialogTitle = ref('添加用例')

const testCaseFormRef = ref(null)
const apiList = ref([])
const testCaseList = ref([])
const fieldMappings = ref([])

const testCaseForm = reactive({
  id: null,
  apiId: null,
  name: '',
  method: 'POST',
  uri: '',
  requestParams: '{}',
  status: 'pending',
  enableChain: false,
  sourceTestCaseId: null,
  category: '',
  tags: '',
  // 价格计算配置
  enablePriceCalc: false,
  symbol: '',
  side: 'BUY'
})

const testCaseRules = {
  apiId: [{ required: true, message: '请选择关联接口', trigger: 'change' }],
  name: [{ required: true, message: '请输入用例名称', trigger: 'blur' }]
}

const assertions = ref([])
const dbAssertion = reactive({
  assertionTable: '',
  assertionField: '',
  assertionCondition: ''
})

const showDbAssertion = computed(() => {
  return assertions.value.some(a => a.type === 'db_assertion')
})

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const loadApiList = async () => {
  try {
    const data = await request.get('/api-interfaces')
    apiList.value = data.list || data || []
  } catch (error) {
    console.error('加载 API 列表失败:', error)
  }
}

const loadTestCaseList = async () => {
  try {
    console.log('正在加载测试用例列表...')
    const data = await testCaseApi.getAll({ pageSize: 1000 })
    console.log('测试用例列表返回数据:', data)
    testCaseList.value = data.list || data || []
    console.log('解析后的测试用例列表:', testCaseList.value)
  } catch (error) {
    console.error('加载测试用例列表失败:', error)
    testCaseList.value = []
  }
}

const handleApiChange = (apiId) => {
  const api = apiList.value.find(item => item.id === apiId)
  if (api) {
    testCaseForm.uri = api.path
    testCaseForm.method = api.method
    testCaseForm.name = `${api.method} ${api.path} - Test Case`
    testCaseForm.category = api.category || ''
    testCaseForm.tags = api.tags || ''
    
    // 从接口中获取请求参数
    if (api.requestBody) {
      try {
        // 如果 requestBody 是字符串，尝试解析
        const params = typeof api.requestBody === 'string' 
          ? JSON.parse(api.requestBody) 
          : api.requestBody
        testCaseForm.requestParams = JSON.stringify(params, null, 2)
      } catch (e) {
        console.error('解析 requestBody 失败:', e)
        testCaseForm.requestParams = api.requestBody
      }
    } else if (api.requestSchema) {
      try {
        // 如果 requestBody 不存在，尝试使用 requestSchema
        const params = typeof api.requestSchema === 'string' 
          ? JSON.parse(api.requestSchema) 
          : api.requestSchema
        testCaseForm.requestParams = JSON.stringify(params, null, 2)
      } catch (e) {
        console.error('解析 requestSchema 失败:', e)
        testCaseForm.requestParams = api.requestSchema
      }
    } else {
      testCaseForm.requestParams = '{}'
    }
  }
}

const loadEnvironmentList = async () => {
  try {
    const data = await request.get('/environments', { params: { pageSize: 100 } })
    environmentList.value = data.list || data || []
  } catch (error) {
    console.error('加载环境配置列表失败:', error)
    environmentList.value = []
  }
}

const loadSignerList = async () => {
  try {
    const data = await request.get('/signer-configs', { params: { pageSize: 100 } })
    signerList.value = data.list || data || []
  } catch (error) {
    console.error('加载签名配置列表失败:', error)
    signerList.value = []
  }
}

const handleDebug = async () => {
  // 先加载环境和签名配置列表
  await loadEnvironmentList()
  await loadSignerList()
  
  // 重置配置表单
  debugConfigForm.environmentId = null
  debugConfigForm.signerConfigId = null
  
  // 显示配置对话框
  debugConfigVisible.value = true
}

/**
 * 预处理 JSON 字符串，为未加引号的 {{变量}} 自动添加引号
 * 例如：{ "id": {{id}} } -> { "id": "{{id}}" }
 */
function prepareJsonParams(str) {
  if (!str || typeof str !== 'string') return str
  // 处理 {{变量}} 及后面的数学表达式（如 {{price}}*0.95），直到遇到 , } ] 或换行
  let result = str
    .replace(/(:\s*)\{\{(\w+)\}\}([^,}\]\n]*)/g, '$1"{{$2}}$3"')
    .replace(/(,\s*)\{\{(\w+)\}\}([^,}\]\n]*)/g, '$1"{{$2}}$3"')
    .replace(/(\[\s*)\{\{(\w+)\}\}([^,}\]\n]*)/g, '$1"{{$2}}$3"')
  // 处理 Python 风格的 True/False/None
  result = result
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/\bNone\b/g, 'null')
  return result
}

const handleDebugConfirm = async () => {
  if (!debugConfigFormRef.value) return
  
  // 验证配置
  if (!debugConfigForm.environmentId) {
    ElMessage.warning('请选择测试环境')
    return
  }
  
  debugging.value = true
  debugResult.value = null
  
  try {
    // 获取测试用例表单数据
    let parsedParams = {}
    if (testCaseForm.requestParams && testCaseForm.requestParams.trim()) {
      try {
        parsedParams = JSON.parse(prepareJsonParams(testCaseForm.requestParams))
      } catch (e) {
        ElMessage.error('请求参数格式错误：' + e.message)
        debugging.value = false
        return
      }
    }
    const requestData = {
      apiId: testCaseForm.apiId,
      method: testCaseForm.method,
      uri: testCaseForm.uri,
      requestParams: parsedParams,
      environmentId: debugConfigForm.environmentId,
      signerConfigId: debugConfigForm.signerConfigId,
      // 添加字段映射相关参数
      enableChain: testCaseForm.enableChain,
      sourceTestCaseId: testCaseForm.sourceTestCaseId,
      fieldMappings: fieldMappings.value,
      // 价格计算参数作为独立字段（不嵌入 requestParams，避免数组序列化丢失）
      enablePriceCalc: testCaseForm.enablePriceCalc || false,
      symbol: testCaseForm.symbol || '',
      side: testCaseForm.side || 'BUY'
    }
    
    // 发送调试请求到后端
    const response = await request.post('/test-cases/debug', requestData)
    
    debugResult.value = {
      status: response.status || response.code || 200,
      time: response.time || 0,
      data: response.data || response
    }
    
    ElMessage.success('调试成功')
  } catch (error) {
    console.error('调试失败:', error)
    debugResult.value = {
      status: error.response?.status || 500,
      time: 0,
      data: { error: error.message }
    }
    ElMessage.error('调试失败：' + error.message)
  } finally {
    debugging.value = false
    debugConfigVisible.value = false
  }
}

const handleSubmit = async () => {
  if (!testCaseFormRef.value) return
  
  await testCaseFormRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        // 处理请求参数
        let requestParamsData = null
        if (testCaseForm.requestParams && testCaseForm.requestParams.trim()) {
          try {
            requestParamsData = JSON.parse(prepareJsonParams(testCaseForm.requestParams))
          } catch (e) {
            ElMessage.error('请求参数格式错误：' + e.message)
            submitting.value = false
            return
          }
        }
        
        // 处理断言配置
        let assertionType = null
        let assertionField = null
        let assertionTable = null
        let assertionCondition = null
        let expectedResult = null
        
        // 如果有断言，将断言转换为后端格式
        if (assertions.value.length > 0) {
          // 如果只有一个断言，使用 assertionCondition 字段
          if (assertions.value.length === 1) {
            const firstAssertion = assertions.value[0]
            
            // 如果是数据库断言
            if (firstAssertion.type === 'db_assertion') {
              assertionType = 'equals'  // 数据库断言使用 equals 类型
              assertionField = firstAssertion.field || dbAssertion.assertionField || null
              assertionTable = dbAssertion.assertionTable || null
              assertionCondition = dbAssertion.assertionCondition || null
            } else {
              // 其他类型断言（statusCode、jsonPath 等）
              assertionType = firstAssertion.operator || 'equals'  // 使用操作符作为断言类型
              assertionField = firstAssertion.field || null
              assertionTable = null
              assertionCondition = firstAssertion.value ? JSON.stringify({ 
                type: firstAssertion.type,
                field: firstAssertion.field,
                value: firstAssertion.value,
                operator: firstAssertion.operator 
              }) : null
            }
          } else {
            // 如果有多个断言，使用 expectedResult 字段
            const assertionsData = assertions.value.map(assertion => {
              // 如果是数据库断言
              if (assertion.type === 'db_assertion') {
                assertionType = 'equals'
                assertionField = assertion.field || dbAssertion.assertionField || null
                assertionTable = dbAssertion.assertionTable || null
                assertionCondition = dbAssertion.assertionCondition || null
              } else {
                // 其他类型断言
                assertionType = assertion.operator || 'equals'
                assertionField = assertion.field || null
                assertionTable = null
                assertionCondition = null
              }
              return {
                type: assertion.type,
                field: assertion.field,
                value: assertion.value,
                operator: assertion.operator
              }
            })
            
            // 将多个断言存储到 expectedResult 字段
            expectedResult = JSON.stringify({ assertions: assertionsData })
          }
        }
        
        const data = {
          apiId: testCaseForm.apiId,
          name: testCaseForm.name,
          method: testCaseForm.method,
          requestParams: requestParamsData,
          status: testCaseForm.status,
          assertionType: assertionType,
          assertionField: assertionField,
          assertionTable: assertionTable,
          assertionCondition: assertionCondition,
          expectedResult: expectedResult,
          enableChain: testCaseForm.enableChain ? 1 : 0,
          sourceTestCaseId: testCaseForm.enableChain ? testCaseForm.sourceTestCaseId : null,
          fieldMappings: testCaseForm.enableChain ? fieldMappings.value.filter(m => m.sourceField && m.targetParam) : null,
          category: testCaseForm.category || null,
          tags: testCaseForm.tags || null,
          // 价格计算参数作为独立字段
          enablePriceCalc: testCaseForm.enablePriceCalc ? 1 : 0,
          symbol: testCaseForm.symbol || null,
          side: testCaseForm.side || null
        }
        
        if (testCaseForm.id) {
          await testCaseApi.update(testCaseForm.id, data)
        } else {
          await testCaseApi.create(data)
        }
        
        ElMessage.success(testCaseForm.id ? '更新成功' : '添加成功')
        
        emit('success', { isEdit: !!testCaseForm.id, keepDialog: keepDialog.value })
        
        if (!keepDialog.value) {
          dialogVisible.value = false
        } else {
          resetForm()
        }
      } catch (error) {
        ElMessage.error('操作失败：' + error.message)
      } finally {
        submitting.value = false
      }
    }
  })
}

const handleDialogClose = () => {
  resetForm()
  debugResult.value = null
  emit('close')
}

const resetForm = () => {
  Object.assign(testCaseForm, {
    id: null,
    apiId: null,
    name: '',
    method: 'POST',
    uri: '',
    requestParams: '{}',
    status: 'pending',
    enableChain: false,
    sourceTestCaseId: null,
    category: '',
    tags: '',
    enablePriceCalc: false,
    symbol: '',
    side: 'BUY'
  })
  assertions.value = []
  fieldMappings.value = []
  Object.assign(dbAssertion, {
    assertionTable: '',
    assertionField: '',
    assertionCondition: ''
  })
  keepDialog.value = false
  testCaseFormRef.value?.clearValidate()
}

const addAssertion = () => {
  assertions.value.push({
    type: 'statusCode',
    operator: 'equals',
    field: '',
    value: ''
  })
}

const removeAssertion = (index) => {
  assertions.value.splice(index, 1)
}

const addFieldMapping = () => {
  fieldMappings.value.push({
    sourceField: '',
    targetParam: ''
  })
}

const removeFieldMapping = (index) => {
  fieldMappings.value.splice(index, 1)
}

const fillFormData = (testCase) => {
  if (!testCase) return
  
  dialogTitle.value = '编辑用例'
  
  testCaseForm.id = testCase.id
  testCaseForm.apiId = testCase.apiId
  testCaseForm.name = testCase.name
  testCaseForm.method = testCase.method
  testCaseForm.uri = testCase.uri || ''
  testCaseForm.status = testCase.status
  testCaseForm.enableChain = testCase.enableChain === 1 || testCase.enableChain === true
  testCaseForm.sourceTestCaseId = testCase.sourceTestCaseId
  testCaseForm.category = testCase.category || ''
  testCaseForm.tags = testCase.tags || ''
  
  // 处理请求参数
  if (testCase.requestParams) {
    const parsedParams = typeof testCase.requestParams === 'string' 
      ? JSON.parse(testCase.requestParams) 
      : testCase.requestParams
    
    // 创建副本，避免修改原始对象（否则关闭弹窗再打开时数据会丢失）
    const params = Array.isArray(parsedParams) ? [...parsedParams] : { ...parsedParams }
    
    // 检查是否有价格计算配置（兼容新旧字段名）
    if (params._priceCalc) {
      testCaseForm.enablePriceCalc = true
      testCaseForm.symbol = params._symbol || params._priceSymbol || ''
      testCaseForm.side = params._side || params._priceSide || 'BUY'
      // 移除价格计算内部字段，不显示在请求参数中（兼容新旧字段名）
      delete params._priceCalc
      delete params._symbol
      delete params._side
      delete params._priceSymbol
      delete params._priceSide
    }
    
    // 如果对象只有数字 key（如 {"0":{...}}），转回数组格式
    if (!Array.isArray(params) && typeof params === 'object' && params !== null) {
      const keys = Object.keys(params)
      if (keys.length > 0 && keys.every(k => /^\d+$/.test(k))) {
        const arr = []
        for (let i = 0; i < keys.length; i++) {
          if (params[i] !== undefined) {
            arr.push(params[i])
          }
        }
        if (arr.length === keys.length) {
          testCaseForm.requestParams = JSON.stringify(arr, null, 2)
        } else {
          testCaseForm.requestParams = JSON.stringify(params, null, 2)
        }
      } else {
        testCaseForm.requestParams = JSON.stringify(params, null, 2)
      }
    } else {
      testCaseForm.requestParams = JSON.stringify(params, null, 2)
    }
  } else {
    testCaseForm.requestParams = ''
  }
  
  // 处理断言配置
  if (testCase.expectedResult) {
    try {
      const result = typeof testCase.expectedResult === 'string' 
        ? JSON.parse(testCase.expectedResult) 
        : testCase.expectedResult
      
      if (result && result.assertions && Array.isArray(result.assertions)) {
        // 如果有多个断言，从 expectedResult 中加载
        assertions.value = result.assertions
        
        // 如果有数据库断言，恢复 dbAssertion 配置
        const dbAssert = result.assertions.find(a => a.type === 'db_assertion')
        if (dbAssert && testCase.assertionTable) {
          dbAssertion.assertionTable = testCase.assertionTable
          dbAssertion.assertionField = dbAssert.field || testCase.assertionField || ''
          dbAssertion.assertionCondition = testCase.assertionCondition || ''
        }
      } else {
        assertions.value = []
      }
    } catch (e) {
      console.error('解析预期结果失败:', e)
      assertions.value = []
    }
  } else if (testCase.assertionCondition) {
    // 如果没有 expectedResult 但有 assertionCondition，将单个断言转换为 assertions 数组
    try {
      const condition = typeof testCase.assertionCondition === 'string' 
        ? JSON.parse(testCase.assertionCondition) 
        : testCase.assertionCondition
      
      if (condition && condition.type) {
        assertions.value = [{
          type: condition.type,
          field: condition.field || '',
          value: condition.value || '',
          operator: condition.operator || 'equals'
        }]
      } else {
        assertions.value = []
      }
    } catch (e) {
      console.error('解析断言条件失败:', e)
      assertions.value = []
    }
  } else {
    assertions.value = []
  }
  
  // 如果没有从 expectedResult 中解析出数据库断言，但数据库字段有值，则使用数据库字段的值
  if (!dbAssertion.assertionTable && testCase.assertionTable) {
    dbAssertion.assertionTable = testCase.assertionTable
  }
  if (!dbAssertion.assertionField && testCase.assertionField) {
    dbAssertion.assertionField = testCase.assertionField
  }
  if (!dbAssertion.assertionCondition && testCase.assertionCondition) {
    dbAssertion.assertionCondition = typeof testCase.assertionCondition === 'string' 
      ? testCase.assertionCondition 
      : JSON.stringify(testCase.assertionCondition, null, 2)
  }
  
  if (testCase.fieldMappings && Array.isArray(testCase.fieldMappings)) {
    fieldMappings.value = testCase.fieldMappings
  } else {
    fieldMappings.value = []
  }
}

const initFormWithApi = (apiItem) => {
  dialogTitle.value = '添加用例'
  
  if (apiItem) {
    testCaseForm.apiId = apiItem.id
    testCaseForm.uri = apiItem.path
    testCaseForm.method = apiItem.method
    testCaseForm.name = `${apiItem.method} ${apiItem.path} - Test Case`
    testCaseForm.category = apiItem.category || ''
    testCaseForm.tags = apiItem.tags || ''
    
    // 从接口中获取请求参数
    if (apiItem.requestBody) {
      try {
        // 如果 requestBody 是字符串，尝试解析
        const params = typeof apiItem.requestBody === 'string' 
          ? JSON.parse(apiItem.requestBody) 
          : apiItem.requestBody
        testCaseForm.requestParams = JSON.stringify(params, null, 2)
      } catch (e) {
        console.error('解析 requestBody 失败:', e)
        testCaseForm.requestParams = apiItem.requestBody
      }
    } else if (apiItem.requestSchema) {
      try {
        // 如果 requestBody 不存在，尝试使用 requestSchema
        const params = typeof apiItem.requestSchema === 'string' 
          ? JSON.parse(apiItem.requestSchema) 
          : apiItem.requestSchema
        testCaseForm.requestParams = JSON.stringify(params, null, 2)
      } catch (e) {
        console.error('解析 requestSchema 失败:', e)
        testCaseForm.requestParams = apiItem.requestSchema
      }
    } else {
      testCaseForm.requestParams = '{}'
    }
  } else {
    testCaseForm.requestParams = '{}'
  }
  
  testCaseForm.enableChain = false
  testCaseForm.sourceTestCaseId = null
  assertions.value = []
  fieldMappings.value = []
  Object.assign(dbAssertion, {
    assertionTable: '',
    assertionField: '',
    assertionCondition: ''
  })
}

watch(() => props.modelValue, async (newVal) => {
  if (newVal) {
    console.log('弹窗打开，开始加载数据...')
    await loadApiList()
    await loadTestCaseList()
    console.log('数据加载完成')
    
    if (props.testCase) {
      fillFormData(props.testCase)
    } else if (props.preselectedApiId) {
      setTimeout(() => {
        const apiItem = apiList.value.find(item => item.id === props.preselectedApiId)
        if (apiItem) {
          initFormWithApi(apiItem)
        }
      }, 100)
    }
  }
})
</script>

<style scoped>
/* 弹窗整体样式 */
.test-case-dialog :deep(.el-dialog) {
  border-radius: 0;
  overflow: hidden;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.15);
  background: #fff;
}

.test-case-dialog :deep(.el-dialog__header) {
  padding: 28px 32px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-bottom: none;
  margin-right: 0;
  position: relative;
}

.test-case-dialog :deep(.el-dialog__header::after) {
  content: '';
  position: absolute;
  bottom: 0;
  left: 32px;
  right: 32px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
}

.test-case-dialog :deep(.el-dialog__title) {
  font-size: 22px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 0.5px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.test-case-dialog :deep(.el-dialog__body) {
  padding: 0;
  background: linear-gradient(180deg, #f8f9fa 0%, #ffffff 100%);
  max-height: 78vh;
  overflow-y: auto;
}

.test-case-dialog :deep(.el-dialog__footer) {
  padding: 20px 32px;
  border-top: 1px solid #e8eaed;
  background-color: #fff;
  box-shadow: 0 -2px 8px rgba(0,0,0,0.04);
}

/* 表单样式 */
:deep(.el-form) {
  padding: 28px 32px;
}

:deep(.el-form-item__label) {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
  letter-spacing: 0.3px;
}

:deep(.el-form-item) {
  margin-bottom: 24px;
}

/* 原生 textarea 样式 */
.json-textarea {
  width: 100%;
  border: 1px solid #e0e3e7;
  padding: 12px 16px;
  font-size: 13px;
  line-height: 1.6;
  color: #303133;
  font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
  resize: vertical;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  background-color: #fff;
}

.json-textarea:hover {
  border-color: #a0a8b0;
  background-color: #fafafa;
}

.json-textarea:focus {
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.12);
  outline: none;
}

.json-textarea::placeholder {
  color: #c0c4cc;
  font-style: italic;
}

/* 卡片分组样式 */
.form-section {
  background: #fff;
  padding: 28px;
  border-radius: 0;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
  margin-bottom: 24px;
  border: 1px solid rgba(232, 234, 237, 0.6);
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.form-section::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  transform: scaleX(0);
  transition: transform 0.3s ease;
}

.form-section:hover::before {
  transform: scaleX(1);
}

.form-section:last-child {
  margin-bottom: 0;
}

.form-section-title {
  font-size: 17px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 14px;
  border-bottom: 2px solid #f0f2f5;
  position: relative;
}

.form-section-title::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 60px;
  height: 2px;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
}

.form-section-title .el-icon {
  color: #667eea;
  font-size: 20px;
  filter: drop-shadow(0 2px 4px rgba(102, 126, 234, 0.3));
}

.section-subtitle {
  font-size: 15px;
  font-weight: 600;
  color: #404040;
  margin: 24px 0 18px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding-left: 12px;
  border-left: 4px solid #667eea;
  background: linear-gradient(90deg, rgba(102, 126, 234, 0.05), transparent);
  padding-right: 12px;
  border-radius: 0 8px 8px 0;
}



/* 表格样式优化 */
:deep(.el-table) {
  border-radius: 0;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8eaed;
}

:deep(.el-table th) {
  background: linear-gradient(180deg, #f5f7fa 0%, #edf0f3 100%);
  color: #404040;
  font-weight: 700;
  font-size: 14px;
  padding: 14px 10px;
  border-bottom: 2px solid #dcdfe3;
}

:deep(.el-table td) {
  padding: 12px 10px;
  color: #606266;
  font-size: 13px;
}

:deep(.el-table--enable-row-hover .el-table__body tr:hover > td) {
  background-color: rgba(102, 126, 234, 0.04);
}

:deep(.el-table__row.current-row > td) {
  background-color: rgba(102, 126, 234, 0.08);
}

:deep(.el-table__empty-text) {
  color: #909399;
  font-style: italic;
}

/* 复选框样式优化 */
.chain-checkbox {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  padding: 4px 0;
}

.chain-checkbox :deep(.el-checkbox__input) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.chain-checkbox :deep(.el-checkbox__label) {
  font-weight: 700;
  color: #667eea;
  padding-left: 10px;
}

.chain-checkbox :deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  background-color: #667eea;
  border-color: #667eea;
}

.chain-checkbox :deep(.el-checkbox__input.is-checked + .el-checkbox__label) {
  color: #667eea;
}

.checkbox-tip {
  color: #909399;
  font-size: 13px;
  font-weight: 400;
  margin-left: 10px;
  font-style: italic;
}

/* 提示信息 */
.tip-text {
  color: #909399;
  font-size: 12px;
  font-style: italic;
  display: block;
  margin-top: 6px;
}

.usage-tips {
  margin-top: 18px;
  border-radius: 0;
  background: linear-gradient(135deg, #ecf5ff 0%, #f0f7ff 100%);
  border: 1px solid #d9ecff;
  padding: 16px 20px;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.08);
}

.usage-tips :deep(.el-alert__title) {
  color: #409EFF;
  font-weight: 700;
  font-size: 15px;
}

.usage-tips :deep(.el-alert__content) {
  color: #606266;
  font-size: 14px;
  line-height: 1.7;
}

.usage-tips ul {
  margin: 10px 0 0;
  padding-left: 24px;
}

.usage-tips li {
  margin: 6px 0;
  line-height: 2;
  position: relative;
}

.usage-tips li::before {
  content: '→';
  position: absolute;
  left: -18px;
  color: #667eea;
  font-weight: bold;
}

.usage-tips code {
  background: linear-gradient(135deg, #fff5e6 0%, #fff9f0 100%);
  padding: 3px 8px;
  border-radius: 0;
  font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
  color: #E6A23C;
  font-size: 13px;
  border: 1px solid rgba(230, 162, 60, 0.2);
  font-weight: 600;
}

/* 调试结果区域 */
.debug-result {
  margin: 24px 32px;
  border: 1px solid #d0e8ff;
  border-radius: 0;
  padding: 24px;
  background: linear-gradient(135deg, #f0f9ff 0%, #e6f4ff 100%);
  box-shadow: 0 4px 16px rgba(64, 158, 255, 0.15);
  position: relative;
  overflow: hidden;
}

.debug-result::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #67C23A 0%, #85d647 100%);
}

.debug-result-title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 18px;
  font-size: 17px;
}

.success-icon {
  color: #67C23A;
  font-size: 22px;
  filter: drop-shadow(0 2px 4px rgba(103, 194, 58, 0.3));
}

.debug-result-content {
  background-color: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 0;
  padding: 18px;
  max-height: 450px;
  overflow: auto;
  font-size: 13px;
  line-height: 1.7;
  color: #404040;
  font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
  box-shadow: inset 0 2px 8px rgba(0,0,0,0.04);
}

.debug-result-content::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.debug-result-content::-webkit-scrollbar-track {
  background: #f5f7fa;
  border-radius: 4px;
}

.debug-result-content::-webkit-scrollbar-thumb {
  background: #c0c4cc;
  border-radius: 4px;
}

.debug-result-content::-webkit-scrollbar-thumb:hover {
  background: #909399;
}

/* 底部按钮布局 */
.form-footer {
  display: flex;
  align-items: center;
  gap: 16px;
  justify-content: space-between;
}

.keep-dialog-checkbox {
  color: #606266;
  font-size: 14px;
  font-weight: 500;
}

.keep-dialog-checkbox :deep(.el-checkbox__label) {
  color: #606266;
}

/* 按钮样式 */
.debug-btn {
  background: linear-gradient(135deg, #E6A23C 0%, #f0b359 100%);
  border: none;
  color: #fff;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(230, 162, 60, 0.3);
}

.debug-btn:hover {
  background: linear-gradient(135deg, #ebb563 0%, #f5c67a 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(230, 162, 60, 0.4);
}

.debug-btn:active {
  transform: translateY(0);
}

.submit-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  color: #fff;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.submit-btn:hover {
  background: linear-gradient(135deg, #764ba2 0%, #856bb5 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
}

.submit-btn:active {
  transform: translateY(0);
}

/* 按钮通用样式 */
:deep(.el-button) {
  border-radius: 0;
  font-weight: 600;
  padding: 11px 24px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  font-size: 14px;
  letter-spacing: 0.3px;
}

:deep(.el-button--primary) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
}

:deep(.el-button--primary:hover) {
  background: linear-gradient(135deg, #764ba2 0%, #856bb5 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
}

:deep(.el-button--success) {
  background: linear-gradient(135deg, #67C23A 0%, #85d647 100%);
  border: none;
}

:deep(.el-button--success:hover) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(103, 194, 58, 0.4);
}

:deep(.el-button--warning) {
  background: linear-gradient(135deg, #E6A23C 0%, #f0b359 100%);
  border: none;
}

:deep(.el-button--warning:hover) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(230, 162, 60, 0.4);
}

:deep(.el-button--danger) {
  background: linear-gradient(135deg, #F56C6C 0%, #f88989 100%);
  border: none;
}

:deep(.el-button--danger:hover) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(245, 108, 108, 0.4);
}

:deep(.el-button:not(.el-button--text):not(.el-button--link)) {
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
}

:deep(.el-button:active) {
  transform: translateY(0);
}

/* 滚动条样式优化 */
:deep(.el-dialog__body::-webkit-scrollbar) {
  width: 10px;
}

:deep(.el-dialog__body::-webkit-scrollbar-track) {
  background: linear-gradient(90deg, #f5f7fa 0%, #fafafa 100%);
  border-radius: 5px;
}

:deep(.el-dialog__body::-webkit-scrollbar-thumb) {
  background: linear-gradient(180deg, #c0c4cc 0%, #a8acb0 100%);
  border-radius: 5px;
  border: 2px solid #f5f7fa;
}

:deep(.el-dialog__body::-webkit-scrollbar-thumb:hover) {
  background: linear-gradient(180deg, #909399 0%, #7a7e82 100%);
}

/* JSON 编辑器字体 */
.json-editor {
  font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
  font-size: 13px;
}

/* 联动配置区域 */
.chain-config {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 2px dashed #e8eaed;
  background: linear-gradient(180deg, rgba(102, 126, 234, 0.02) 0%, transparent 100%);
  padding-bottom: 8px;
}

/* 数据库断言区域 */
.db-assertion-section {
  margin-top: 24px;
  padding: 24px;
  background: linear-gradient(135deg, #f8f9fa 0%, #fcfcfc 100%);
  border-radius: 0;
  border: 1px dashed #dcdfe3;
  box-shadow: inset 0 2px 8px rgba(0,0,0,0.03);
}

/* 小按钮样式（表格内） */
:deep(.el-button--small) {
  padding: 6px 14px;
  font-size: 13px;
  border-radius: 0;
}

:deep(.el-button--small .el-icon) {
  font-size: 16px;
}

/* 链接按钮样式 */
:deep(.el-button--link) {
  color: #F56C6C;
  font-weight: 600;
  padding: 6px 12px;
}

:deep(.el-button--link:hover) {
  color: #f78989;
  text-decoration: underline;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .test-case-dialog :deep(.el-dialog) {
    width: 95% !important;
  }
  
  :deep(.el-form) {
    padding: 20px;
  }
  
  .form-section {
    padding: 20px;
  }
  
  .form-section-title {
    font-size: 16px;
  }
}
</style>
