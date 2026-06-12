const { TestReport, TestPlan, Environment } = require('../models');

/**
 * 创建测试报告
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.createTestReport = async (req, res) => {
  try {
    // 创建新的测试报告记录
    const testReport = await TestReport.create(req.body);
    res.status(201).json(testReport);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取所有测试报告（支持分页和搜索）
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getAllTestReports = async (req, res) => {
  try {
    const { testPlanId, status, page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);
    
    // 构建查询条件
    const where = {};
    if (testPlanId) {
      where.testPlanId = testPlanId;
    }
    if (status) {
      where.status = status;
    }
    
    // 分页查询
    const { count, rows } = await TestReport.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']]
    });
    
    res.status(200).json({
      list: rows,
      total: count,
      page: parseInt(page),
      pageSize: limit
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取指定测试计划下的所有测试报告（支持分页和日期范围）
 * @param {Object} req - Express 请求对象（包含 params.testPlanId）
 * @param {Object} res - Express 响应对象
 */
exports.getTestReports = async (req, res) => {
  try {
    const { testPlanId } = req.params;
    const { startDate, endDate, page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);
    
    // 构建查询条件
    const where = { testPlanId };
    
    // 添加日期范围过滤
    if (startDate) {
      where.startTime = { [require('sequelize').Op.gte]: new Date(startDate) };
    }
    if (endDate) {
      where.endTime = { [require('sequelize').Op.lte]: new Date(endDate) };
    }
    
    // 分页查询，关联测试计划和环境信息
    const { count, rows } = await TestReport.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: TestPlan,
          attributes: ['name']
        },
        {
          model: Environment,
          attributes: ['name']
        }
      ]
    });
    
    // 格式化返回数据
    const formattedReports = rows.map(report => {
      let testPlanName = '';
      let testTaskName = '';
      let environment = '';
      
      // 从关联数据中获取测试计划名称
      if (report.TestPlan) {
        testPlanName = report.TestPlan.name;
      }
      
      // 从关联数据中获取环境名称
      if (report.Environment) {
        environment = report.Environment.name;
      }
      
      // 从 details 字段中解析测试任务名称
      try {
        if (report.details) {
          const details = JSON.parse(report.details);
          if (details.testTaskName) {
            testTaskName = details.testTaskName;
          }
        }
      } catch (error) {
        // 解析失败时使用空字符串
      }
      
      return {
        id: report.id,
        testPlanId: report.testPlanId,
        testPlanName,
        testTaskName,
        totalTests: report.totalTests,
        passedTests: report.passedTests,
        failedTests: report.failedTests,
        environment,
        createdAt: report.createdAt,
        details: report.details
      };
    });
    
    res.status(200).json({
      list: formattedReports,
      total: count,
      page: parseInt(page),
      pageSize: limit
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 根据 ID 获取单个测试报告详情
 * @param {Object} req - Express 请求对象（包含 params.id）
 * @param {Object} res - Express 响应对象
 */
exports.getTestReport = async (req, res) => {
  try {
    // 根据 ID 查询测试报告
    const testReport = await TestReport.findByPk(req.params.id);
    if (!testReport) {
      res.status(404).json({ message: 'Test report not found' });
    } else {
      res.status(200).json(testReport);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 更新测试报告信息
 * @param {Object} req - Express 请求对象（包含 params.id 和 body）
 * @param {Object} res - Express 响应对象
 */
exports.updateTestReport = async (req, res) => {
  try {
    // 根据 ID 查询测试报告
    const testReport = await TestReport.findByPk(req.params.id);
    if (!testReport) {
      res.status(404).json({ message: 'Test report not found' });
    } else {
      // 更新测试报告信息
      await testReport.update(req.body);
      res.status(200).json(testReport);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 删除测试报告
 * @param {Object} req - Express 请求对象（包含 params.id）
 * @param {Object} res - Express 响应对象
 */
exports.deleteTestReport = async (req, res) => {
  try {
    // 根据 ID 查询测试报告
    const testReport = await TestReport.findByPk(req.params.id);
    if (!testReport) {
      res.status(404).json({ message: 'Test report not found' });
    } else {
      // 删除测试报告
      await testReport.destroy();
      res.status(204).json();
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取测试报告统计数据
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getTestReportStatistics = async (req, res) => {
  try {
    const { testPlanId, startDate, endDate } = req.query;
    
    // 构建查询条件
    const where = {};
    if (testPlanId) {
      where.testPlanId = testPlanId;
    }
    if (startDate) {
      where.startTime = { [require('sequelize').Op.gte]: new Date(startDate) };
    }
    if (endDate) {
      where.endTime = { [require('sequelize').Op.lte]: new Date(endDate) };
    }
    
    // 获取所有测试报告
    const testReports = await TestReport.findAll({ where });
    
    // 计算成功率趋势（按天）
    const dailyStats = {};
    const failureReasons = { '接口错误': 0, '断言失败': 0, '超时': 0 };
    
    testReports.forEach(report => {
      // 按天统计
      const date = new Date(report.startTime).toISOString().split('T')[0];
      if (!dailyStats[date]) {
        dailyStats[date] = { total: 0, passed: 0 };
      }
      dailyStats[date].total += report.totalTests;
      dailyStats[date].passed += report.passedTests;
      
      // 分析失败原因
            try {
              if (report.details) {
                const details = JSON.parse(report.details);
                if (details.results) {
                  details.results.forEach(result => {
                    if (result.status === 'fail') {
                      if (result.failureReason) {
                        switch (result.failureReason) {
                          case '超时':
                            failureReasons['超时']++;
                            break;
                          case 'status code':
                            failureReasons['status code']++;
                            break;
                          case '断言错误':
                            failureReasons['断言失败']++;
                            break;
                          default:
                            failureReasons['接口错误']++;
                            break;
                        }
                      } else if (result.error) {
                        if (result.error.includes('timeout')) {
                          failureReasons['超时']++;
                        } else {
                          failureReasons['接口错误']++;
                        }
                      } else {
                        failureReasons['断言失败']++;
                      }
                    }
                  });
                }
              }
            } catch (error) {
              // 解析失败时忽略
            }
    });
    
    // 转换成功率趋势数据
    const trendData = Object.entries(dailyStats)
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([date, stats]) => {
        const rate = stats.total > 0 ? Math.round((stats.passed / stats.total) * 100) : 0;
        return { date, rate };
      });
    
    // 转换失败分布数据
    const failureData = Object.entries(failureReasons)
      .map(([name, value]) => ({ name, value }))
      .filter(item => item.value > 0);
    
    res.status(200).json({
      trend: trendData,
      failureDistribution: failureData
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
