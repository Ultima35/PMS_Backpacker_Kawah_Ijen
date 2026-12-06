const sequelize = require('../config/database');
const User = require('./User');
const BookingChannel = require('./BookingChannel');
const Unit = require('./Unit');
const Guest = require('./Guest');
const Reservation = require('./Reservation');
const ReservationStay = require('./ReservationStay');
const Transaction = require('./Transaction');
const SystemSetting = require('./SystemSetting');

// ── Associations ──

// Guest <-> Reservation
Guest.hasMany(Reservation, { foreignKey: 'guest_id', as: 'reservations' });
Reservation.belongsTo(Guest, { foreignKey: 'guest_id', as: 'guest' });

// BookingChannel <-> Reservation
BookingChannel.hasMany(Reservation, { foreignKey: 'booking_channel_id', as: 'reservations' });
Reservation.belongsTo(BookingChannel, { foreignKey: 'booking_channel_id', as: 'bookingChannel' });

// Reservation <-> ReservationStay
Reservation.hasMany(ReservationStay, { foreignKey: 'reservation_id', as: 'stays', onDelete: 'CASCADE' });
ReservationStay.belongsTo(Reservation, { foreignKey: 'reservation_id', as: 'reservation' });

// Unit <-> ReservationStay
Unit.hasMany(ReservationStay, { foreignKey: 'unit_id', as: 'stays' });
ReservationStay.belongsTo(Unit, { foreignKey: 'unit_id', as: 'unit' });

// Reservation <-> Transaction
Reservation.hasMany(Transaction, { foreignKey: 'reservation_id', as: 'transactions' });
Transaction.belongsTo(Reservation, { foreignKey: 'reservation_id', as: 'reservation' });

// User <-> Transaction
User.hasMany(Transaction, { foreignKey: 'user_id', as: 'transactions' });
Transaction.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

module.exports = {
  sequelize,
  User,
  BookingChannel,
  Unit,
  Guest,
  Reservation,
  ReservationStay,
  Transaction,
  SystemSetting,
};
