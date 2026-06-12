const { Api } = require('../models');

/**
 * 创建 API 接口
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.createApi = async (req, res) => {
  try {
    // 创建新的 API 接口记录
    const api = await Api.create(req.body);
    res.status(201).json(api);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取所有 API 接口（支持分页和搜索）
 * @param {Object} req - Express 请求对象
 * @param {Object} res - Express 响应对象
 */
exports.getAllApis = async (req, res) => {
  try {
    const { name, method, page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);
    
    // 构建查询条件
    const where = {};
    if (name) {
      where.name = { [require('sequelize').Op.like]: `%${name}%` };
    }
    if (method) {
      where.method = method;
    }
    
    // 分页查询
    const { count, rows } = await Api.findAndCountAll({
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
 * 根据 ID 获取单个 API 接口详情
 * @param {Object} req - Express 请求对象（包含 params.id）
 * @param {Object} res - Express 响应对象
 */
exports.getApi = async (req, res) => {
  try {
    // 根据 ID 查询 API 接口
    const api = await Api.findByPk(req.params.id);
    if (!api) {
      res.status(404).json({ message: 'API not found' });
    } else {
      res.status(200).json(api);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 更新 API 接口信息
 * @param {Object} req - Express 请求对象（包含 params.id 和 body）
 * @param {Object} res - Express 响应对象
 */
exports.updateApi = async (req, res) => {
  try {
    // 根据 ID 查询 API 接口
    const api = await Api.findByPk(req.params.id);
    if (!api) {
      res.status(404).json({ message: 'API not found' });
    } else {
      // 更新 API 接口信息
      await api.update(req.body);
      res.status(200).json(api);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 删除 API 接口
 * @param {Object} req - Express 请求对象（包含 params.id）
 * @param {Object} res - Express 响应对象
 */
exports.deleteApi = async (req, res) => {
  try {
    // 根据 ID 查询 API 接口
    const api = await Api.findByPk(req.params.id);
    if (!api) {
      res.status(404).json({ message: 'API not found' });
    } else {
      // 删除 API 接口
      await api.destroy();
      res.status(204).json();
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
