const { DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;

const TagConfig = sequelize.define('TagConfig', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  category: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '分类：spot-现货，futures-合约'
  },
  tagName: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '标签名称',
    field: 'tag_name'
  },
  sortOrder: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '排序顺序',
    field: 'sort_order'
  }
}, {
  tableName: 'tag_configs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  underscored: true,
  indexes: [
    { fields: ['category'] },
    { fields: ['tag_name'] }
  ]
});

module.exports = TagConfig;
