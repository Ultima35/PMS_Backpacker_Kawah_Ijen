const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ReservationStay = sequelize.define('ReservationStay', {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true,
  },
  reservation_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    references: {
      model: 'reservations',
      key: 'id',
    },
  },
  unit_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'units',
      key: 'id',
    },
  },
  stay_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  nightly_rate: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  is_extension_night: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  stay_status: {
    type: DataTypes.ENUM('ACTIVE', 'MOVED_FROM', 'RELEASED_BY_CANCEL'),
    defaultValue: 'ACTIVE',
  },
}, {
  tableName: 'reservation_stays',
  timestamps: false,
});

module.exports = ReservationStay;
