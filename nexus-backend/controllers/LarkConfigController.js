const { LarkConfig } = require('../models');

/**
 * 获取所有飞书配置
 */
exports.getAllLarkConfigs = async (req, res) => {
  try {
    const { enabled, page = 1, pageSize = 10 } = req.query;
    
    const query = {};
    if (enabled !== undefined) {
      query.enabled = enabled === 'true' ? 1 : 0;
    }

    const offset = (page - 1) * pageSize;
    const { count, rows } = await LarkConfig.findAndCountAll({
      where: query,
      order: [['created_at', 'DESC']],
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
 * 获取单个飞书配置
 */
exports.getLarkConfig = async (req, res) => {
  try {
    const config = await LarkConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '配置不存在' });
    }
    res.status(200).json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 创建飞书配置
 */
exports.createLarkConfig = async (req, res) => {
  try {
    const { name, webhook_url, webhookUrl, enabled, description } = req.body;

    // 兼容驼峰和下划线两种格式
    let finalWebhookUrl = webhookUrl || webhook_url;
    
    // 清理 Webhook 地址，移除前后的反引号和空格
    if (finalWebhookUrl) {
      finalWebhookUrl = finalWebhookUrl.trim().replace(/^`|`$/g, '');
    }

    // 验证必填字段
    if (!name || !finalWebhookUrl) {
      return res.status(400).json({ message: '名称和 Webhook 地址为必填项' });
    }

    const config = await LarkConfig.create({
      name,
      webhookUrl: finalWebhookUrl,
      enabled: enabled !== undefined ? (enabled ? 1 : 0) : 1,
      description: description || null
    });

    res.status(201).json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 更新飞书配置
 */
exports.updateLarkConfig = async (req, res) => {
  try {
    const config = await LarkConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '配置不存在' });
    }

    const { name, webhook_url, webhookUrl, enabled, description } = req.body;

    // 兼容驼峰和下划线两种格式
    let finalWebhookUrl = webhookUrl !== undefined ? webhookUrl : webhook_url;
    
    // 清理 Webhook 地址，移除前后的反引号和空格
    if (finalWebhookUrl) {
      finalWebhookUrl = finalWebhookUrl.trim().replace(/^`|`$/g, '');
    }

    await config.update({
      name: name || config.name,
      webhookUrl: finalWebhookUrl !== undefined ? finalWebhookUrl : config.webhookUrl,
      enabled: enabled !== undefined ? (enabled ? 1 : 0) : config.enabled,
      description: description !== undefined ? description : config.description
    });

    res.status(200).json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 删除飞书配置
 */
exports.deleteLarkConfig = async (req, res) => {
  try {
    const config = await LarkConfig.findByPk(req.params.id);
    if (!config) {
      return res.status(404).json({ message: '配置不存在' });
    }

    await config.destroy();
    res.status(200).json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * 测试发送飞书消息
 */
exports.testLarkWebhook = async (req, res) => {
  try {
    let { webhook_url } = req.body;
    
    // 清理 Webhook 地址，移除前后的反引号和空格
    if (webhook_url) {
      webhook_url = webhook_url.trim().replace(/^`|`$/g, '');
    }
    
    if (!webhook_url) {
      return res.status(400).json({ message: 'Webhook 地址不能为空' });
    }

    const testMessage = {
      msg_type: 'text',
      content: {
        text: '【系统配置测试】这是一条测试消息，用于验证飞书 Webhook 配置是否正确。'
      }
    };

    const headers = {
      'Content-Type': 'application/json'
    };

    const response = await fetch(webhook_url, {
      method: 'POST',
      headers,
      body: JSON.stringify(testMessage)
    });

    const result = await response.json();

    if (response.ok && result.StatusCode === 0) {
      res.status(200).json({ message: '测试发送成功' });
    } else {
      res.status(400).json({ message: '测试发送失败', error: result });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
