const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;

/**
 * 飞书消息配置模型
 * 用于管理飞书 Webhook 通知配置
 */
const LarkConfig = sequelize.define('LarkConfig', {
  // 配置名称
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '配置名称'
  },
  // Webhook 地址
  webhookUrl: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: '飞书 Webhook 地址',
    field: 'webhook_url'
  },
  // 是否启用
  enabled: {
    type: DataTypes.TINYINT(1),
    defaultValue: 1,
    comment: '是否启用：0-禁用，1-启用'
  },
  // 描述说明
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '描述说明'
  }
}, {
  tableName: 'lark_configs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  underscored: true,
  indexes: [
    { fields: ['enabled'] }
  ]
});

module.exports = LarkConfig;
