<template>
  <div class="test-report-list">
    <el-card>
      <div class="search-bar">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 240px;"
          @change="handleSearch"
        />
        <el-select
          v-model="searchForm.testPlanId"
          placeholder="选择测试计划"
          clearable
          style="width: 200px;"
          @change="handleSearch"
        >
          <el-option
            v-for="item in planList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
      </div>

      <!-- 统计卡片 -->
      <el-row :gutter="20" style="margin-bottom: 20px;">
        <el-col :span="6">
          <el-card shadow="hover">
            <div class="stat-item">
              <div class="stat-label">总执行次数</div>
              <div class="stat-value">{{ statistics.total }}</div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover">
            <div class="stat-item">
              <div class="stat-label">成功次数</div>
              <div class="stat-value" style="color: #67C23A;">{{ statistics.success }}</div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover">
            <div class="stat-item">
              <div class="stat-label">失败次数</div>
              <div class="stat-value" style="color: #F56C6C;">{{ statistics.failed }}</div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover">
            <div class="stat-item">
              <div class="stat-label">成功率</div>
              <div class="stat-value" style="color: #409EFF;">{{ statistics.rate }}%</div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 图表 -->
      <el-row :gutter="20">
        <el-col :span="12">
          <el-card>
            <template #header>成功率趋势</template>
            <div ref="trendChartRef" class="chart"></div>
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card>
            <template #header>失败分布</template>
            <div ref="pieChartRef" class="chart"></div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 表格 -->
      <el-table v-loading="loading" :data="tableData" style="width: 100%; margin-top: 20px;" border>
        <el-table-column prop="testPlanName" label="测试计划" min-width="150" />
        <el-table-column prop="testTaskName" label="测试任务" min-width="150" />
        <el-table-column prop="totalTests" label="总用例数" width="100" />
        <el-table-column prop="passedTests" label="通过" width="80">
          <template #default="{ row }">
            <span style="color: #67C23A;">{{ row.passedTests }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="failedTests" label="失败" width="80">
          <template #default="{ row }">
            <span style="color: #F56C6C;">{{ row.failedTests }}</span>
          </template>
        </el-table-column>
        <el-table-column label="成功率" width="120">
          <template #default="{ row }">
            <el-progress
              :percentage="calculateRate(row)"
              :color="getProgressColor(row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="environment" label="环境" width="100" />
        <el-table-column prop="createdAt" label="执行时间" width="180" />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleViewDetail(row)">
              详情
            </el-button>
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

    <!-- 详情对话框 -->
    <el-dialog v-model="detailVisible" title="执行详情" width="900px">
      <el-table :data="detailData" style="width: 100%" border max-height="500">
        <el-table-column prop="apiName" label="接口名称" min-width="150" />
        <el-table-column prop="uri" label="URI" min-width="150" />
        <el-table-column prop="method" label="方法" width="80">
          <template #default="{ row }">
            <el-tag :type="getMethodType(row.method)" size="small">{{ row.method }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'pass' ? 'success' : 'danger'" size="small">
              {{ row.status === 'pass' ? '通过' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="请求数据" width="100">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="showJson(row.requestData)">
              查看
            </el-button>
          </template>
        </el-table-column>
        <el-table-column label="响应数据" width="100">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="showJson(row.responseData)">
              查看
            </el-button>
          </template>
        </el-table-column>
        <el-table-column label="断言结果" min-width="150">
          <template #default="{ row }">
            <span :style="{ color: row.assertionResult ? '#67C23A' : '#F56C6C' }">
              {{ row.assertionResult ? '通过' : '失败' }}
            </span>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <!-- JSON 查看对话框 -->
    <el-dialog v-model="jsonVisible" title="JSON 数据" width="700px">
      <pre class="json-content">{{ jsonContent }}</pre>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Search } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { testReportApi, testPlanApi } from '@/api'

const loading = ref(false)
const dateRange = ref([])
const planList = ref([])

const searchForm = reactive({ testPlanId: '' })
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })
const tableData = ref([])

const statistics = reactive({ total: 0, success: 0, failed: 0, rate: 0 })

const trendChartRef = ref(null)
const pieChartRef = ref(null)
let trendChart = null
let pieChart = null

const detailVisible = ref(false)
const jsonVisible = ref(false)
const detailData = ref([])
const jsonContent = ref('')

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      ...searchForm,
      startDate: dateRange.value?.[0],
      endDate: dateRange.value?.[1],
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    let data
    if (searchForm.testPlanId) {
      // 获取指定测试计划的测试报告
      data = await testReportApi.getByPlan(searchForm.testPlanId, params)
    } else {
      // 获取所有测试报告
      data = await testReportApi.getAll(params)
    }
    
    // 处理数据，从details中提取测试计划名称、测试任务名称和环境
    tableData.value = (data.list || data || []).map(report => {
      let testPlanName = ''
      let testTaskName = ''
      let environment = ''
      
      try {
        if (report.details) {
          const details = typeof report.details === 'string' ? JSON.parse(report.details) : report.details
          if (details.testPlanName) {
            testPlanName = details.testPlanName
          }
          if (details.environment) {
            environment = details.environment
          }
          if (details.results && details.results.length > 0) {
            testTaskName = details.results[0].taskName || ''
          }
        }
      } catch (error) {
        // 解析失败时使用空字符串
      }
      
      return {
        ...report,
        testPlanName,
        testTaskName,
        environment
      }
    })
    
    pagination.total = data.total || (Array.isArray(data) ? data.length : 0)
    calculateStatistics()
    // 加载统计数据并更新图表
    await loadStatistics()
  } catch (error) {
    console.error('加载失败:', error)
  } finally {
    loading.value = false
  }
}

const loadStatistics = async () => {
  try {
    const params = {
      ...searchForm,
      startDate: dateRange.value?.[0],
      endDate: dateRange.value?.[1]
    }
    const response = await testReportApi.getStatistics(params)
    // 确保数据结构正确
    const data = {
      trend: response.trend || [],
      failureDistribution: response.failureDistribution || []
    }
    updateCharts(data)
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

const loadPlanList = async () => {
  try {
    // 获取所有测试计划
    const data = await testPlanApi.getAll({ page: 1, pageSize: 1000 })
    planList.value = data.list || data || []
  } catch (error) {
    console.error('加载计划列表失败:', error)
  }
}

const calculateStatistics = () => {
  const total = tableData.value.reduce((sum, item) => sum + (item.totalTests || 0), 0)
  const success = tableData.value.reduce((sum, item) => sum + (item.passedTests || 0), 0)
  const failed = tableData.value.reduce((sum, item) => sum + (item.failedTests || 0), 0)
  const rate = total > 0 ? Math.round((success / total) * 100) : 0
  
  statistics.total = total
  statistics.success = success
  statistics.failed = failed
  statistics.rate = rate
}

const calculateRate = (row) => {
  if (row.totalTests === 0) return 0
  return Math.round((row.passedTests / row.totalTests) * 100)
}

const getProgressColor = (row) => {
  const rate = calculateRate(row)
  if (rate >= 90) return '#67C23A'
  if (rate >= 70) return '#E6A23C'
  return '#F56C6C'
}

const getMethodType = (method) => {
  const types = { GET: 'success', POST: 'primary', PUT: 'warning', DELETE: 'danger', PATCH: 'info' }
  return types[method] || 'info'
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleViewDetail = async (row) => {
  try {
    if (row.details) {
      const details = typeof row.details === 'string' ? JSON.parse(row.details) : row.details
      if (details.results && details.results.length > 0) {
        detailData.value = details.results.map(result => ({
          apiName: result.caseName || result.name || '未知接口',
          uri: result.uri || result.path || '',
          method: result.method || '',
          status: result.status || 'unknown',
          requestData: result.requestParams ? JSON.stringify(result.requestParams, null, 2) : '{}',
          responseData: JSON.stringify(result.apiResponse || {}, null, 2),
          assertionResult: result.status === 'pass'
        }))
      } else {
        detailData.value = []
      }
    } else {
      detailData.value = []
    }
  } catch (error) {
    console.error('解析测试报告详情失败:', error)
    detailData.value = []
  }
  detailVisible.value = true
}

const showJson = (content) => {
  jsonContent.value = typeof content === 'string' ? content : JSON.stringify(content, null, 2)
  jsonVisible.value = true
}

const initCharts = () => {
  if (trendChartRef.value) {
    trendChart = echarts.init(trendChartRef.value)
    trendChart.setOption({
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: [] },
      yAxis: { type: 'value', min: 0, max: 100 },
      series: [{
        name: '成功率',
        type: 'line',
        data: [],
        itemStyle: { color: '#409EFF' }
      }]
    })
  }

  if (pieChartRef.value) {
    pieChart = echarts.init(pieChartRef.value)
    pieChart.setOption({
      tooltip: { trigger: 'item' },
      series: [{
        name: '失败分布',
        type: 'pie',
        radius: '50%',
        data: []
      }]
    })
  }
}

const updateCharts = (data) => {
  if (trendChart && data.trend) {
    const dates = data.trend.map(item => item.date)
    const rates = data.trend.map(item => item.rate)
    
    trendChart.setOption({
      xAxis: { type: 'category', data: dates },
      series: [{
        name: '成功率',
        type: 'line',
        data: rates,
        itemStyle: { color: '#409EFF' }
      }]
    })
  }
  
  if (pieChart && data.failureDistribution) {
    let pieData = []
    if (data.failureDistribution.length > 0) {
      const colors = ['#F56C6C', '#E6A23C', '#909399', '#409EFF', '#67C23A']
      pieData = data.failureDistribution.map((item, index) => ({
        ...item,
        itemStyle: { color: colors[index % colors.length] }
      }))
    } else {
      // 当没有失败数据时，显示默认提示
      pieData = [{ name: '无失败数据', value: 1, itemStyle: { color: '#909399' } }]
    }
    
    pieChart.setOption({
      series: [{
        name: '失败分布',
        type: 'pie',
        radius: '50%',
        data: pieData
      }]
    })
  }
}

onMounted(async () => {
  // 先初始化图表，然后加载数据
  initCharts()
  // 加载测试计划列表，然后自动加载所有测试报告
  await loadPlanList()
  await loadData()
  
  window.addEventListener('resize', () => {
    trendChart?.resize()
    pieChart?.resize()
  })
})
</script>

<style scoped>
.test-report-list {
  padding: 20px;
}

.search-bar {
  margin-bottom: 20px;
  display: flex;
  gap: 10px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 10px;
}

.stat-value {
  font-size: 32px;
  font-weight: 600;
  color: #303133;
}

.chart {
  height: 300px;
  width: 100%;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.json-content {
  background: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  font-family: 'Courier New', Courier, monospace;
  font-size: 13px;
  max-height: 500px;
  overflow: auto;
}
</style>
