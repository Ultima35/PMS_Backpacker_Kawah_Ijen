const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Guest = sequelize.define('Guest', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  full_name: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  gender: {
    type: DataTypes.ENUM('MALE', 'FEMALE'),
    allowNull: true,
  },
  phone_whatsapp: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  identity_type: {
    type: DataTypes.ENUM('KTP', 'PASSPORT', 'SIM', 'OTHER'),
    defaultValue: 'KTP',
  },
  identity_number: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'guests',
  timestamps: false,
});

module.exports = Guest;
