const { Op, fn, col, literal } = require('sequelize');
const sequelize = require('../config/database');
const { Transaction, Reservation, ReservationStay, Unit, User, BookingChannel } = require('../models');

// GET /api/reports/daily-cash
exports.dailyCash = async (req, res, next) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().slice(0, 10);

    const startOfDay = new Date(targetDate + ' 00:00:00');
    const endOfDay = new Date(targetDate + ' 23:59:59');

    const transactions = await Transaction.findAll({
      where: {
        created_at: { [Op.between]: [startOfDay, endOfDay] },
      },
      include: [
        { model: Reservation, as: 'reservation', attributes: ['id', 'booking_code'] },
        { model: User, as: 'user', attributes: ['id', 'name'] },
      ],
      order: [['created_at', 'ASC']],
    });

    const cashIn = transactions
      .filter(t => t.cash_flow_direction === 'CASH_IN')
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    const cashOut = transactions
      .filter(t => t.cash_flow_direction === 'CASH_OUT')
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    res.json({
      success: true,
      data: {
        date: targetDate,
        total_cash_in: cashIn,
        total_cash_out: cashOut,
        net_cash: cashIn - cashOut,
        transactions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reports/revenue (ADMIN only)
exports.revenue = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({ success: false, message: 'start_date and end_date are required.' });
    }

    const where = {
      created_at: { [Op.between]: [new Date(start_date), new Date(end_date + ' 23:59:59')] },
      reservation_status: { [Op.notIn]: ['CANCELLED'] },
    };

    const reservations = await Reservation.findAll({
      where,
      include: [
        { model: BookingChannel, as: 'bookingChannel', attributes: ['id', 'code', 'name', 'channel_type'] },
      ],
    });

    const totalGross = reservations.reduce((sum, r) => sum + parseFloat(r.gross_room_amount), 0);
    const totalOtaFee = reservations.reduce((sum, r) => sum + parseFloat(r.ota_fee_amount), 0);
    const totalNet = reservations.reduce((sum, r) => sum + parseFloat(r.net_revenue_amount), 0);
    const totalEci = reservations.reduce((sum, r) => sum + parseFloat(r.early_check_in_fee), 0);
    const totalLco = reservations.reduce((sum, r) => sum + parseFloat(r.late_check_out_fee), 0);

    // Group by channel
    const byChannel = {};
    reservations.forEach(r => {
      const key = r.bookingChannel ? r.bookingChannel.code : 'UNKNOWN';
      if (!byChannel[key]) {
        byChannel[key] = { channel: r.bookingChannel, count: 0, gross: 0, ota_fee: 0, net: 0 };
      }
      byChannel[key].count++;
      byChannel[key].gross += parseFloat(r.gross_room_amount);
      byChannel[key].ota_fee += parseFloat(r.ota_fee_amount);
      byChannel[key].net += parseFloat(r.net_revenue_amount);
    });

    res.json({
      success: true,
      data: {
        period: { start_date, end_date },
        total_reservations: reservations.length,
        total_gross_revenue: totalGross,
        total_ota_fees: totalOtaFee,
        total_net_revenue: totalNet,
        total_early_check_in_fees: totalEci,
        total_late_check_out_fees: totalLco,
        by_channel: Object.values(byChannel),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reports/occupancy
exports.occupancy = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({ success: false, message: 'start_date and end_date are required.' });
    }

    // Get bookable units count
    const bookableUnits = await Unit.findAll({
      where: {
        unit_category: { [Op.in]: ['PRIVATE_ROOM', 'DORM_BED'] },
        status: 'AVAILABLE',
      },
    });
    const totalUnits = bookableUnits.length;

    // Generate dates
    const dates = [];
    const current = new Date(start_date);
    const end = new Date(end_date);
    while (current < end) {
      dates.push(current.toISOString().slice(0, 10));
      current.setDate(current.getDate() + 1);
    }

    // Count active stays per date
    const staysByDate = await ReservationStay.findAll({
      where: {
        stay_date: { [Op.in]: dates },
        stay_status: 'ACTIVE',
      },
      attributes: [
        'stay_date',
        [fn('COUNT', col('id')), 'occupied_count'],
      ],
      group: ['stay_date'],
      raw: true,
    });

    const stayMap = {};
    staysByDate.forEach(s => {
      stayMap[s.stay_date] = parseInt(s.occupied_count, 10);
    });

    const dailyOccupancy = dates.map(date => {
      const occupied = stayMap[date] || 0;
      return {
        date,
        total_units: totalUnits,
        occupied,
        available: totalUnits - occupied,
        occupancy_rate: totalUnits > 0 ? parseFloat(((occupied / totalUnits) * 100).toFixed(1)) : 0,
      };
    });

    const totalNights = dates.length * totalUnits;
    const totalOccupied = dailyOccupancy.reduce((sum, d) => sum + d.occupied, 0);

    res.json({
      success: true,
      data: {
        period: { start_date, end_date },
        total_bookable_units: totalUnits,
        average_occupancy_rate: totalNights > 0 ? parseFloat(((totalOccupied / totalNights) * 100).toFixed(1)) : 0,
        daily: dailyOccupancy,
      },
    });
  } catch (error) {
    next(error);
  }
};
