<template>
  <div class="tools-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span class="page-title">工具集</span>
        </div>
      </template>

      <el-row :gutter="20">
        <el-col v-for="tool in toolList" :key="tool.id" :xs="24" :sm="12" :md="8" :lg="6">
          <el-card shadow="hover" class="tool-card">
            <div class="tool-card-content">
              <div class="tool-icon">
                <el-icon :size="32"><component :is="tool.icon" /></el-icon>
              </div>
              <div class="tool-name">{{ tool.name }}</div>
              <div class="tool-desc">{{ tool.description }}</div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup>
import { Tools } from '@element-plus/icons-vue'

const toolList = [
  {
    id: 1,
    name: '接口调试工具',
    icon: Tools,
    description: '快速调试和测试 API 接口',
    url: ''
  }
]
</script>

<style scoped>
.tools-page {
  padding: 0;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
}

.tool-card {
  margin-bottom: 20px;
  cursor: pointer;
  transition: transform 0.2s;
}

.tool-card:hover {
  transform: translateY(-4px);
}

.tool-card-content {
  text-align: center;
  padding: 10px 0;
}

.tool-icon {
  margin-bottom: 12px;
  color: #409eff;
}

.tool-name {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 8px;
  color: #303133;
}

.tool-desc {
  font-size: 13px;
  color: #909399;
  line-height: 1.5;
}
</style>