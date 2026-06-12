const { TestTask, TestCase } = require('../models');

/**
 * 创建测试任务
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.createTestTask = async (req, res) => {
  try {
    // 将 testCaseIds 数组转换为 JSON 字符串
    const data = { ...req.body };
    if (data.testCaseIds && Array.isArray(data.testCaseIds)) {
      data.testCaseIds = JSON.stringify(data.testCaseIds);
    } else if (!data.testCaseIds) {
      data.testCaseIds = '[]';
    }
    
    // 创建新的测试任务记录
    const testTask = await TestTask.create(data);
    res.status(201).json(testTask);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取所有测试任务（支持分页和搜索）
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getAllTestTasks = async (req, res) => {
  try {
    const { name, page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);
    
    // 构建查询条件
    const where = {};
    if (name) {
      where.name = { [require('sequelize').Op.like]: `%${name}%` };
    }
    
    // 分页查询
    const { count, rows } = await TestTask.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']]
    });
    
    // 解析 testCaseIds 字段，并过滤掉不存在的用例
    const tasks = await Promise.all(rows.map(async task => {
      const taskData = task.toJSON();
      let testCaseIds = [];
      try {
        testCaseIds = taskData.testCaseIds ? JSON.parse(taskData.testCaseIds) : [];
      } catch (e) {
        testCaseIds = [];
      }
      
      // 验证用例 ID 是否存在
      if (testCaseIds.length > 0) {
        const existingCases = await TestCase.findAll({
          where: { id: testCaseIds },
          attributes: ['id']
        });
        const existingIds = existingCases.map(tc => tc.id);
        taskData.testCaseIds = existingIds;
      } else {
        taskData.testCaseIds = [];
      }
      
      return taskData;
    }));
    
    res.status(200).json({
      list: tasks,
      total: count,
      page: parseInt(page),
      pageSize: limit
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 根据 ID 获取单个测试任务详情
 * @param {Object} req - Express 请求对象（包含 params.id）
 * @param {Object} res - Express 响应对象
 */
exports.getTestTask = async (req, res) => {
  try {
    // 根据 ID 查询测试任务
    const testTask = await TestTask.findByPk(req.params.id);
    if (!testTask) {
      res.status(404).json({ message: 'Test task not found' });
    } else {
      // 解析 testCaseIds 字段
      const taskData = testTask.toJSON();
      try {
        taskData.testCaseIds = taskData.testCaseIds ? JSON.parse(taskData.testCaseIds) : [];
      } catch (e) {
        taskData.testCaseIds = [];
      }
      res.status(200).json(taskData);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 更新测试任务信息
 * @param {Object} req - Express 请求对象（包含 params.id 和 body）
 * @param {Object} res - Express 响应对象
 */
exports.updateTestTask = async (req, res) => {
  try {
    // 根据 ID 查询测试任务
    const testTask = await TestTask.findByPk(req.params.id);
    if (!testTask) {
      res.status(404).json({ message: 'Test task not found' });
    } else {
      // 将 testCaseIds 数组转换为 JSON 字符串
      const data = { ...req.body };
      if (data.testCaseIds && Array.isArray(data.testCaseIds)) {
        data.testCaseIds = JSON.stringify(data.testCaseIds);
      }
      
      // 更新测试任务信息
      await testTask.update(data);
      
      // 返回更新后的数据
      const updatedData = testTask.toJSON();
      try {
        updatedData.testCaseIds = updatedData.testCaseIds ? JSON.parse(updatedData.testCaseIds) : [];
      } catch (e) {
        updatedData.testCaseIds = [];
      }
      
      res.status(200).json(updatedData);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 删除测试任务
 * @param {Object} req - Express 请求对象（包含 params.id）
 * @param {Object} res - Express 响应对象
 */
exports.deleteTestTask = async (req, res) => {
  try {
    // 根据 ID 查询测试任务
    const testTask = await TestTask.findByPk(req.params.id);
    if (!testTask) {
      res.status(404).json({ message: 'Test task not found' });
    } else {
      // 删除测试任务
      await testTask.destroy();
      res.status(204).json();
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
