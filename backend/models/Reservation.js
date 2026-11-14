const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Reservation = sequelize.define('Reservation', {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true,
  },
  booking_code: {
    type: DataTypes.STRING(40),
    allowNull: false,
    unique: true,
  },
  guest_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'guests',
      key: 'id',
    },
  },
  booking_channel_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'booking_channels',
      key: 'id',
    },
  },
  reservation_status: {
    type: DataTypes.ENUM('RESERVED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'HOUSE_USE'),
    defaultValue: 'RESERVED',
  },
  early_check_in_fee: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  late_check_out_fee: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  gross_room_amount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  ota_fee_amount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  net_revenue_amount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  payment_status: {
    type: DataTypes.ENUM('UNPAID', 'PARTIAL_DP', 'PAID', 'REFUNDED'),
    defaultValue: 'UNPAID',
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'reservations',
  timestamps: false,
});

module.exports = Reservation;
