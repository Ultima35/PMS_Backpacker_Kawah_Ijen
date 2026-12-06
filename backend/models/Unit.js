const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Unit = sequelize.define('Unit', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  unit_code: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true,
  },
  unit_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  room_type_label: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  unit_category: {
    type: DataTypes.ENUM('PRIVATE_ROOM', 'DORM_ROOM', 'DORM_BED'),
    allowNull: false,
  },
  gender_policy: {
    type: DataTypes.ENUM('MIXED', 'FEMALE_ONLY', 'MALE_ONLY'),
    defaultValue: 'MIXED',
  },
  parent_unit_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'units',
      key: 'id',
    },
  },
  base_price: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  status: {
    type: DataTypes.ENUM('AVAILABLE', 'MAINTENANCE', 'CLOSED'),
    defaultValue: 'AVAILABLE',
  },
}, {
  tableName: 'units',
  timestamps: false,
});

// Self-referencing association
Unit.hasMany(Unit, { as: 'beds', foreignKey: 'parent_unit_id' });
Unit.belongsTo(Unit, { as: 'parentUnit', foreignKey: 'parent_unit_id' });

module.exports = Unit;
