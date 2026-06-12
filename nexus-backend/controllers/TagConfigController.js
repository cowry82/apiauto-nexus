const { TagConfig, CategoryConfig } = require('../models');

exports.getAllTagConfigs = async (req, res) => {
  try {
    const { category } = req.query;
    const where = {};
    if (category) {
      where.category = category;
    }
    const configs = await TagConfig.findAll({
      where,
      order: [['sort_order', 'ASC'], ['id', 'ASC']]
    });
    res.status(200).json(configs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getTagConfig = async (req, res) => {
  try {
    const config = await TagConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '标签配置不存在' });
    }
    res.status(200).json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createTagConfig = async (req, res) => {
  try {
    const { category, tagName, sortOrder } = req.body;
    if (!category || !tagName) {
      return res.status(400).json({ message: '分类和标签名称为必填项' });
    }
    // 验证分类是否存在
    const categoryConfig = await CategoryConfig.findOne({ where: { categoryKey: category } });
    if (!categoryConfig) {
      return res.status(400).json({ message: '分类不存在，请先添加分类配置' });
    }
    const config = await TagConfig.create({
      category,
      tagName,
      sortOrder: sortOrder || 0
    });
    res.status(201).json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateTagConfig = async (req, res) => {
  try {
    const config = await TagConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '标签配置不存在' });
    }
    const { category, tagName, sortOrder } = req.body;
    if (category) {
      const categoryConfig = await CategoryConfig.findOne({ where: { categoryKey: category } });
      if (!categoryConfig) {
        return res.status(400).json({ message: '分类不存在，请先添加分类配置' });
      }
    }
    await config.update({
      category: category !== undefined ? category : config.category,
      tagName: tagName !== undefined ? tagName : config.tagName,
      sortOrder: sortOrder !== undefined ? sortOrder : config.sortOrder
    });
    res.status(200).json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteTagConfig = async (req, res) => {
  try {
    const config = await TagConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '标签配置不存在' });
    }
    await config.destroy();
    res.status(200).json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
