const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BookingChannel = sequelize.define('BookingChannel', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  code: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  channel_type: {
    type: DataTypes.ENUM('OTA', 'DIRECT', 'INTERNAL'),
    allowNull: false,
  },
  default_fee_percentage: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0.00,
  },
}, {
  tableName: 'booking_channels',
  timestamps: false,
});

module.exports = BookingChannel;
