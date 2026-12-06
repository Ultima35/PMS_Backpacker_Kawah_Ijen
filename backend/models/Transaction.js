const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Transaction = sequelize.define('Transaction', {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true,
  },
  reservation_id: {
    type: DataTypes.BIGINT,
    allowNull: true,
    references: {
      model: 'reservations',
      key: 'id',
    },
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  transaction_type: {
    type: DataTypes.ENUM('PAYMENT', 'REFUND', 'REFUND_OUT', 'ADD_ON', 'PENALTY', 'OPERATIONAL_EXPENSE'),
    allowNull: false,
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  cash_flow_direction: {
    type: DataTypes.ENUM('CASH_IN', 'CASH_OUT'),
    allowNull: false,
  },
  payment_method: {
    type: DataTypes.ENUM('CASH', 'TRANSFER', 'TRANSFER_BCA', 'QRIS', 'OTA_VCC', 'OTA_SETTLEMENT'),
    allowNull: false,
  },
  notes: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'transactions',
  timestamps: false,
});

module.exports = Transaction;
