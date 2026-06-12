const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;

/**
 * 签名配置模型
 * 用于管理不同场景下的 API 签名密钥
 */
const SignerConfig = sequelize.define('SignerConfig', {
  // 配置名称
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '配置名称'
  },
  // 签名类型：openapi-开放平台签名，frontend-前端签名
  type: {
    type: DataTypes.ENUM('openapi', 'frontend'),
    allowNull: false,
    defaultValue: 'openapi',
    comment: '签名类型：openapi-开放平台签名，frontend-前端签名'
  },
  // API Key
  apiKey: {
    type: DataTypes.STRING(255),
    allowNull: false,
    comment: 'API Key',
    field: 'api_key'
  },
  // API Secret
  apiSecret: {
    type: DataTypes.STRING(500),
    allowNull: false,
    comment: 'API Secret',
    field: 'api_secret'
  },
  // 描述说明
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '描述说明'
  },
  // 是否为默认配置
  isDefault: {
    type: DataTypes.TINYINT(1),
    defaultValue: 0,
    comment: '是否为默认配置：0-否，1-是',
    field: 'is_default'
  }
}, {
  tableName: 'signer_configs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  underscored: true,
  indexes: [
    { fields: ['type'] },
    { fields: ['is_default'] }
  ]
});

module.exports = SignerConfig;
