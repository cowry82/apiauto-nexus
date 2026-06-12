const { DataTypes } = require('sequelize');
const sequelize = require('../config/database').app;

const CategoryConfig = sequelize.define('CategoryConfig', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  categoryKey: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    comment: '分类标识，如 spot、futures',
    field: 'category_key'
  },
  categoryName: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '分类显示名称，如 现货、合约',
    field: 'category_name'
  },
  sortOrder: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '排序顺序',
    field: 'sort_order'
  }
}, {
  tableName: 'category_configs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  underscored: true,
  indexes: [
    { fields: ['category_key'], unique: true }
  ]
});

module.exports = CategoryConfig;