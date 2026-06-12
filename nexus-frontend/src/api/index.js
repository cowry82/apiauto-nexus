import apiClient from '@/utils/request'

/**
 * 环境管理 API
 */
export const environmentApi = {
  // 获取所有环境（支持分页和搜索）
  getAll(params) {
    return apiClient.get('/environments', { params })
  },
  
  // 获取单个环境
  getById(id) {
    return apiClient.get(`/environments/${id}`)
  },
  
  // 创建环境
  create(data) {
    return apiClient.post('/environments', data)
  },
  
  // 更新环境
  update(id, data) {
    return apiClient.put(`/environments/${id}`, data)
  },
  
  // 删除环境
  delete(id) {
    return apiClient.delete(`/environments/${id}`)
  }
}

/**
 * API 管理 API
 */
export const apiApi = {
  // 获取所有 API（支持分页和搜索）
  getAll(params) {
    return apiClient.get('/apis', { params })
  },
  
  // 获取单个 API
  getById(id) {
    return apiClient.get(`/apis/${id}`)
  },
  
  // 创建 API
  create(data) {
    return apiClient.post('/apis', data)
  },
  
  // 更新 API
  update(id, data) {
    return apiClient.put(`/apis/${id}`, data)
  },
  
  // 删除 API
  delete(id) {
    return apiClient.delete(`/apis/${id}`)
  }
}

/**
 * 测试用例管理 API
 */
export const testCaseApi = {
  // 获取所有测试用例（支持分页和搜索）
  getAll(params) {
    return apiClient.get('/test-cases', { params })
  },
  
  // 获取单个测试用例
  getById(id) {
    return apiClient.get(`/test-cases/${id}`)
  },
  
  // 创建测试用例
  create(data) {
    return apiClient.post('/test-cases', data)
  },
  
  // 更新测试用例
  update(id, data) {
    return apiClient.put(`/test-cases/${id}`, data)
  },
  
  // 删除测试用例
  delete(id) {
    return apiClient.delete(`/test-cases/${id}`)
  },
  
  // 执行测试用例（单接口执行）
  execute(id, data = {}) {
    return apiClient.post(`/test-cases/${id}/execute`, data)
  }
}

/**
 * 测试任务管理 API
 */
export const testTaskApi = {
  // 获取所有测试任务（支持分页和搜索）
  getAll(params) {
    return apiClient.get('/test-tasks', { params })
  },
  
  // 获取单个测试任务
  getById(id) {
    return apiClient.get(`/test-tasks/${id}`)
  },
  
  // 创建测试任务
  create(data) {
    return apiClient.post('/test-tasks', data)
  },
  
  // 更新测试任务
  update(id, data) {
    return apiClient.put(`/test-tasks/${id}`, data)
  },
  
  // 删除测试任务
  delete(id) {
    return apiClient.delete(`/test-tasks/${id}`)
  }
}

/**
 * 测试计划管理 API
 */
export const testPlanApi = {
  // 获取所有测试计划（支持分页和搜索）
  getAll(params) {
    return apiClient.get('/test-plans', { params })
  },
  
  // 获取单个测试计划
  getById(id) {
    return apiClient.get(`/test-plans/${id}`)
  },
  
  // 创建测试计划
  create(data) {
    return apiClient.post('/test-plans', data)
  },
  
  // 更新测试计划
  update(id, data) {
    return apiClient.put(`/test-plans/${id}`, data)
  },
  
  // 删除测试计划
  delete(id) {
    return apiClient.delete(`/test-plans/${id}`)
  },
  
  // 执行测试计划
  execute(id) {
    return apiClient.post(`/test-plans/${id}/execute`)
  }
}

/**
 * 测试报告管理 API
 */
export const testReportApi = {
  // 获取所有测试报告（支持分页和搜索）
  getAll(params) {
    return apiClient.get('/test-reports', { params })
  },
  
  // 获取单个测试报告
  getById(id) {
    return apiClient.get(`/test-reports/${id}`)
  },
  
  // 获取指定测试计划的测试报告
  getByPlan(testPlanId, params) {
    return apiClient.get(`/test-plans/${testPlanId}/test-reports`, { params })
  },
  
  // 获取测试报告统计数据
  getStatistics(params) {
    return apiClient.get('/test-reports/statistics', { params })
  },
  
  // 创建测试报告
  create(data) {
    return apiClient.post('/test-reports', data)
  },
  
  // 更新测试报告
  update(id, data) {
    return apiClient.put(`/test-reports/${id}`, data)
  },
  
  // 删除测试报告
  delete(id) {
    return apiClient.delete(`/test-reports/${id}`)
  }
}

/**
 * 签名配置管理 API
 */
export const signerConfigApi = {
  // 获取所有签名配置（支持分页和搜索）
  getAll(params) {
    return apiClient.get('/signer-configs', { params })
  },
  
  // 获取单个签名配置
  getById(id) {
    return apiClient.get(`/signer-configs/${id}`)
  },
  
  // 创建签名配置
  create(data) {
    return apiClient.post('/signer-configs', data)
  },
  
  // 更新签名配置
  update(id, data) {
    return apiClient.put(`/signer-configs/${id}`, data)
  },
  
  // 删除签名配置
  delete(id) {
    return apiClient.delete(`/signer-configs/${id}`)
  }
}

/**
 * 飞书消息配置管理 API
 */
export const larkConfigApi = {
  // 获取所有飞书配置（支持分页和搜索）
  getAll(params) {
    return apiClient.get('/lark-configs', { params })
  },
  
  // 获取单个飞书配置
  getById(id) {
    return apiClient.get(`/lark-configs/${id}`)
  },
  
  // 创建飞书配置
  create(data) {
    return apiClient.post('/lark-configs', data)
  },
  
  // 更新飞书配置
  update(id, data) {
    return apiClient.put(`/lark-configs/${id}`, data)
  },
  
  // 删除飞书配置
  delete(id) {
    return apiClient.delete(`/lark-configs/${id}`)
  },
  
  // 测试发送飞书消息
  testWebhook(data) {
    return apiClient.post('/lark-configs/test-webhook', data)
  }
}

/**
 * 日志管理 API
 */
export const logApi = {
  // 获取日志文件列表
  getLogFiles() {
    return apiClient.get('/logs')
  },
  
  // 获取日志文件内容
  getLogFileContent(filename, params) {
    return apiClient.get(`/logs/${filename}`, { params })
  },
  
  // 获取日志等级
  getLogLevel() {
    return apiClient.get('/logs/config/level')
  },
  
  // 设置日志等级
  setLogLevel(level) {
    return apiClient.put('/logs/config/level', { level })
  },
  
  // 搜索日志
  searchLogs(params) {
    return apiClient.get('/logs/search', { params })
  },
  
  // 清理日志
  cleanupLogs(days) {
    return apiClient.delete('/logs/cleanup', { params: { days } })
  }
}

/**
 * 标签配置管理 API
 */
export const tagConfigApi = {
  // 获取所有标签配置
  getAll(params) {
    return apiClient.get('/tag-configs', { params })
  },
  
  // 获取单个标签配置
  getById(id) {
    return apiClient.get(`/tag-configs/${id}`)
  },
  
  // 创建标签配置
  create(data) {
    return apiClient.post('/tag-configs', data)
  },
  
  // 更新标签配置
  update(id, data) {
    return apiClient.put(`/tag-configs/${id}`, data)
  },
  
  // 删除标签配置
  delete(id) {
    return apiClient.delete(`/tag-configs/${id}`)
  }
}

/**
 * 分类配置管理 API
 */
export const categoryConfigApi = {
  // 获取所有分类配置
  getAll(params) {
    return apiClient.get('/category-configs', { params })
  },

  // 获取单个分类配置
  getById(id) {
    return apiClient.get(`/category-configs/${id}`)
  },

  // 创建分类配置
  create(data) {
    return apiClient.post('/category-configs', data)
  },

  // 更新分类配置
  update(id, data) {
    return apiClient.put(`/category-configs/${id}`, data)
  },

  // 删除分类配置
  delete(id) {
    return apiClient.delete(`/category-configs/${id}`)
  }
}
