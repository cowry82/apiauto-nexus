const { CategoryConfig } = require('../models');

exports.getAllCategoryConfigs = async (req, res) => {
  try {
    const configs = await CategoryConfig.findAll({
      order: [['sort_order', 'ASC'], ['id', 'ASC']]
    });
    res.status(200).json(configs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getCategoryConfig = async (req, res) => {
  try {
    const config = await CategoryConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '分类配置不存在' });
    }
    res.status(200).json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createCategoryConfig = async (req, res) => {
  try {
    const { categoryKey, categoryName, sortOrder } = req.body;
    if (!categoryKey || !categoryName) {
      return res.status(400).json({ message: '分类标识和分类名称为必填项' });
    }
    const config = await CategoryConfig.create({
      categoryKey,
      categoryName,
      sortOrder: sortOrder || 0
    });
    res.status(201).json(config);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: '分类标识已存在' });
    }
    res.status(500).json({ error: error.message });
  }
};

exports.updateCategoryConfig = async (req, res) => {
  try {
    const config = await CategoryConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '分类配置不存在' });
    }
    const { categoryKey, categoryName, sortOrder } = req.body;
    await config.update({
      categoryKey: categoryKey !== undefined ? categoryKey : config.categoryKey,
      categoryName: categoryName !== undefined ? categoryName : config.categoryName,
      sortOrder: sortOrder !== undefined ? sortOrder : config.sortOrder
    });
    res.status(200).json(config);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: '分类标识已存在' });
    }
    res.status(500).json({ error: error.message });
  }
};

exports.deleteCategoryConfig = async (req, res) => {
  try {
    const config = await CategoryConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '分类配置不存在' });
    }
    await config.destroy();
    res.status(200).json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};