const { Environment } = require('../models');

/**
 * 创建环境配置
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.createEnvironment = async (req, res) => {
  try {
    // 创建新的环境配置记录
    const environment = await Environment.create(req.body);
    res.status(201).json(environment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取所有环境配置（支持分页和搜索）
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getAllEnvironments = async (req, res) => {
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
    const { count, rows } = await Environment.findAndCountAll({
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
 * 根据 ID 获取单个环境配置详情
 * @param {Object} req - Express 请求对象（包含 params.id）
 * @param {Object} res - Express 响应对象
 */
exports.getEnvironment = async (req, res) => {
  try {
    // 根据 ID 查询环境配置
    const environment = await Environment.findByPk(req.params.id);
    if (!environment) {
      res.status(404).json({ message: 'Environment not found' });
    } else {
      res.status(200).json(environment);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 更新环境配置信息
 * @param {Object} req - Express 请求对象（包含 params.id 和 body）
 * @param {Object} res - Express 响应对象
 */
exports.updateEnvironment = async (req, res) => {
  try {
    // 根据 ID 查询环境配置
    const environment = await Environment.findByPk(req.params.id);
    if (!environment) {
      res.status(404).json({ message: 'Environment not found' });
    } else {
      // 更新环境配置信息
      await environment.update(req.body);
      res.status(200).json(environment);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 删除环境配置
 * @param {Object} req - Express 请求对象（包含 params.id）
 * @param {Object} res - Express 响应对象
 */
exports.deleteEnvironment = async (req, res) => {
  try {
    // 根据 ID 查询环境配置
    const environment = await Environment.findByPk(req.params.id);
    if (!environment) {
      res.status(404).json({ message: 'Environment not found' });
    } else {
      // 删除环境配置
      await environment.destroy();
      res.status(204).json();
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
