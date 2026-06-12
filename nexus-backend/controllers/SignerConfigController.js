const { SignerConfig } = require('../models');

/**
 * 获取所有签名配置
 */
exports.getAllSignerConfigs = async (req, res) => {
  try {
    const { type, page = 1, pageSize = 10 } = req.query;
    
    const query = {};
    if (type) {
      query.type = type;
    }

    const offset = (page - 1) * pageSize;
    const { count, rows } = await SignerConfig.findAndCountAll({
      where: query,
      order: [['is_default', 'DESC'], ['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: parseInt(offset)
    });

    res.status(200).json({
      list: rows,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 获取单个签名配置
 */
exports.getSignerConfig = async (req, res) => {
  try {
    const config = await SignerConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '配置不存在' });
    }
    res.status(200).json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 创建签名配置
 */
exports.createSignerConfig = async (req, res) => {
  try {
    const { name, type, api_key, api_secret, apiKey, apiSecret, description, is_default, isDefault } = req.body;

    // 兼容驼峰和下划线两种格式
    const finalApiKey = apiKey || api_key;
    const finalApiSecret = apiSecret || api_secret;
    const finalIsDefault = isDefault !== undefined ? isDefault : is_default;

    // 验证必填字段
    if (!name || !finalApiKey || !finalApiSecret) {
      return res.status(400).json({ message: '名称、API Key 和 API Secret 为必填项' });
    }

    // 如果设置为默认，先将其他默认配置取消
    if (finalIsDefault) {
      await SignerConfig.update(
        { is_default: 0 },
        { where: { type: type || 'openapi' } }
      );
    }

    const config = await SignerConfig.create({
      name,
      type: type || 'openapi',
      apiKey: finalApiKey,
      apiSecret: finalApiSecret,
      description: description || null,
      isDefault: finalIsDefault ? 1 : 0
    });

    res.status(201).json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 更新签名配置
 */
exports.updateSignerConfig = async (req, res) => {
  try {
    const config = await SignerConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '配置不存在' });
    }

    const { name, type, api_key, api_secret, apiKey, apiSecret, description, is_default, isDefault } = req.body;

    // 兼容驼峰和下划线两种格式
    const finalApiKey = apiKey !== undefined ? apiKey : api_key;
    const finalApiSecret = apiSecret !== undefined ? apiSecret : api_secret;
    const finalIsDefault = isDefault !== undefined ? isDefault : is_default;

    // 如果设置为默认，先将其他默认配置取消
    if (finalIsDefault && config.type !== type) {
      await SignerConfig.update(
        { is_default: 0 },
        { where: { type: type || config.type } }
      );
    } else if (finalIsDefault && config.type === type) {
      await SignerConfig.update(
        { is_default: 0 },
        { where: { id: { [require('sequelize').Op.ne]: req.params.id }, type } }
      );
    }

    await config.update({
      name: name || config.name,
      type: type || config.type,
      apiKey: finalApiKey !== undefined ? finalApiKey : config.apiKey,
      apiSecret: finalApiSecret !== undefined ? finalApiSecret : config.apiSecret,
      description: description !== undefined ? description : config.description,
      isDefault: finalIsDefault !== undefined ? (finalIsDefault ? 1 : 0) : config.isDefault
    });

    res.status(200).json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 删除签名配置
 */
exports.deleteSignerConfig = async (req, res) => {
  try {
    const config = await SignerConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '配置不存在' });
    }

    await config.destroy();
    res.status(200).json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
