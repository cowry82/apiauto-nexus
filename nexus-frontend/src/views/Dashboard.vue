<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <!-- 统计卡片 -->
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background-color: #409EFF;">
              <el-icon><Document /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ statistics.testPlans }}</div>
              <div class="stat-label">测试计划</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background-color: #67C23A;">
              <el-icon><List /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ statistics.testTasks }}</div>
              <div class="stat-label">测试任务</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background-color: #E6A23C;">
              <el-icon><DocumentCopy /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ statistics.testCases }}</div>
              <div class="stat-label">测试用例</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background-color: #F56C6C;">
              <el-icon><DataLine /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ statistics.successRate }}%</div>
              <div class="stat-label">成功率</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>测试趋势</span>
            </div>
          </template>
          <div ref="trendChartRef" class="chart"></div>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>成功率分布</span>
            </div>
          </template>
          <div ref="pieChartRef" class="chart"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最近执行记录 -->
    <el-card style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>最近执行记录</span>
          <el-button type="primary" size="small" @click="$router.push('/test-reports')">
            查看更多
          </el-button>
        </div>
      </template>

      <el-table :data="recentReports" style="width: 100%">
        <el-table-column prop="testPlanName" label="测试计划" />
        <el-table-column prop="testTaskName" label="测试任务" />
        <el-table-column prop="totalTests" label="总用例数" width="100" />
        <el-table-column prop="passedTests" label="通过数" width="100">
          <template #default="{ row }">
            <span style="color: #67C23A;">{{ row.passedTests }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="failedTests" label="失败数" width="100">
          <template #default="{ row }">
            <span style="color: #F56C6C;">{{ row.failedTests }}</span>
          </template>
        </el-table-column>
        <el-table-column label="成功率" width="100">
          <template #default="{ row }">
            <el-progress
              :percentage="calculateSuccessRate(row)"
              :color="getProgressColor(row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="执行时间" width="180" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Document, List, DocumentCopy, DataLine } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { testReportApi } from '@/api'

const statistics = reactive({
  testPlans: 0,
  testTasks: 0,
  testCases: 0,
  successRate: 0
})

const trendChartRef = ref(null)
const pieChartRef = ref(null)
let trendChart = null
let pieChart = null

const recentReports = ref([])

const calculateSuccessRate = (row) => {
  if (row.totalTests === 0) return 0
  return Math.round((row.passedTests / row.totalTests) * 100)
}

const getProgressColor = (row) => {
  const rate = calculateSuccessRate(row)
  if (rate >= 90) return '#67C23A'
  if (rate >= 70) return '#E6A23C'
  return '#F56C6C'
}

const initCharts = () => {
  // 趋势图
  if (trendChartRef.value) {
    trendChart = echarts.init(trendChartRef.value)
    trendChart.setOption({
      tooltip: {
        trigger: 'axis'
      },
      legend: {
        data: ['通过', '失败']
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '通过',
          type: 'line',
          data: [120, 132, 101, 134, 90, 230, 210],
          itemStyle: { color: '#67C23A' }
        },
        {
          name: '失败',
          type: 'line',
          data: [20, 18, 19, 23, 29, 33, 31],
          itemStyle: { color: '#F56C6C' }
        }
      ]
    })
  }

  // 饼图
  if (pieChartRef.value) {
    pieChart = echarts.init(pieChartRef.value)
    pieChart.setOption({
      tooltip: {
        trigger: 'item'
      },
      legend: {
        orient: 'vertical',
        left: 'left'
      },
      series: [
        {
          name: '测试结果',
          type: 'pie',
          radius: '50%',
          data: [
            { value: 1048, name: '成功', itemStyle: { color: '#67C23A' } },
            { value: 300, name: '失败', itemStyle: { color: '#F56C6C' } },
            { value: 50, name: '未执行', itemStyle: { color: '#909399' } }
          ],
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          }
        }
      ]
    })
  }
}

const loadStatistics = async () => {
  // 模拟数据，实际应从后端获取
  statistics.testPlans = 12
  statistics.testTasks = 28
  statistics.testCases = 156
  statistics.successRate = 92.5
}

const loadRecentReports = async () => {
  try {
    const data = [
      {
        id: 1,
        testPlanName: '登录功能测试',
        testTaskName: '冒烟测试',
        totalTests: 10,
        passedTests: 9,
        failedTests: 1,
        createdAt: '2026-03-18 10:30:00'
      },
      {
        id: 2,
        testPlanName: '订单功能测试',
        testTaskName: '回归测试',
        totalTests: 20,
        passedTests: 18,
        failedTests: 2,
        createdAt: '2026-03-18 09:15:00'
      }
    ]
    recentReports.value = data
  } catch (error) {
    console.error('加载最近报告失败:', error)
  }
}

onMounted(() => {
  loadStatistics()
  loadRecentReports()
  initCharts()
  
  window.addEventListener('resize', () => {
    trendChart?.resize()
    pieChart?.resize()
  })
})
</script>

<style scoped>
.dashboard {
  padding: 20px;
}

.stat-card {
  display: flex;
  align-items: center;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 15px;
}

.stat-icon .el-icon {
  font-size: 30px;
  color: #fff;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #303133;
  line-height: 1;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart {
  height: 300px;
  width: 100%;
}
</style>
