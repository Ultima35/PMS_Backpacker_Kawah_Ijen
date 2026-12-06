const { Op } = require('sequelize');
const sequelize = require('../config/database');
const { Reservation, ReservationStay, Guest, BookingChannel, Unit, Transaction, SystemSetting } = require('../models');
const { body, validationResult } = require('express-validator');

// Generate booking code: BK-YYYYMMDD-XXXX
const generateBookingCode = async () => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `BK-${dateStr}-`;

  const lastBooking = await Reservation.findOne({
    where: { booking_code: { [Op.like]: `${prefix}%` } },
    order: [['booking_code', 'DESC']],
  });

  let seq = 1;
  if (lastBooking) {
    const lastSeq = parseInt(lastBooking.booking_code.split('-').pop(), 10);
    seq = lastSeq + 1;
  }

  return `${prefix}${String(seq).padStart(4, '0')}`;
};

// Get date array between start and end (exclusive of end = checkout date)
const getDateRange = (startDate, endDate) => {
  const dates = [];
  const current = new Date(startDate);
  const end = new Date(endDate);
  while (current < end) {
    dates.push(current.toISOString().slice(0, 10));
    current.setDate(current.getDate() + 1);
  }
  return dates;
};

exports.validateReservation = [
  body('guest_id').isInt().withMessage('Valid guest_id is required.'),
  body('booking_channel_id').isInt().withMessage('Valid booking_channel_id is required.'),
  body('check_in_date').isDate().withMessage('Valid check_in_date is required.'),
  body('check_out_date').isDate().withMessage('Valid check_out_date is required.'),
  body('unit_id').isInt().withMessage('Valid unit_id is required.'),
  body('nightly_rate').isDecimal().withMessage('Valid nightly_rate is required.'),
];

exports.getAll = async (req, res, next) => {
  try {
    const { status, start_date, end_date, channel_id } = req.query;
    const where = {};

    if (status) where.reservation_status = status;
    if (channel_id) where.booking_channel_id = channel_id;
    if (start_date && end_date) {
      where.created_at = { [Op.between]: [new Date(start_date), new Date(end_date + ' 23:59:59')] };
    } else if (start_date) {
      where.created_at = { [Op.gte]: new Date(start_date) };
    } else if (end_date) {
      where.created_at = { [Op.lte]: new Date(end_date + ' 23:59:59') };
    }

    const reservations = await Reservation.findAll({
      where,
      include: [
        { model: Guest, as: 'guest', attributes: ['id', 'full_name', 'phone_whatsapp'] },
        { model: BookingChannel, as: 'bookingChannel', attributes: ['id', 'code', 'name'] },
        {
          model: ReservationStay, as: 'stays',
          where: { stay_status: 'ACTIVE' },
          required: false,
          include: [{ model: Unit, as: 'unit', attributes: ['id', 'unit_code', 'unit_name'] }],
        },
      ],
      order: [['id', 'DESC']],
    });

    res.json({ success: true, data: reservations });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const reservation = await Reservation.findByPk(req.params.id, {
      include: [
        { model: Guest, as: 'guest' },
        { model: BookingChannel, as: 'bookingChannel' },
        {
          model: ReservationStay, as: 'stays',
          include: [{ model: Unit, as: 'unit' }],
          order: [['stay_date', 'ASC']],
        },
        {
          model: Transaction, as: 'transactions',
          order: [['created_at', 'DESC']],
        },
      ],
    });

    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    res.json({ success: true, data: reservation });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      await t.rollback();
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { guest_id, booking_channel_id, check_in_date, check_out_date, unit_id, nightly_rate } = req.body;

    // Validate dates
    if (new Date(check_in_date) >= new Date(check_out_date)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Check-out date must be after check-in date.' });
    }

    // Get the unit
    const unit = await Unit.findByPk(unit_id);
    if (!unit) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Unit not found.' });
    }

    // Validate dorm gender policy
    if (unit.unit_category === 'DORM_BED' && unit.gender_policy !== 'MIXED') {
      const guest = await Guest.findByPk(guest_id);
      if (guest && guest.gender) {
        const genderMap = { 'FEMALE_ONLY': 'FEMALE', 'MALE_ONLY': 'MALE' };
        if (genderMap[unit.gender_policy] && genderMap[unit.gender_policy] !== guest.gender) {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: `This dorm bed is ${unit.gender_policy}. Guest gender (${guest.gender}) does not match.`,
          });
        }
      }
    }

    // Check availability
    const stayDates = getDateRange(check_in_date, check_out_date);
    const conflicting = await ReservationStay.findOne({
      where: {
        unit_id,
        stay_date: { [Op.in]: stayDates },
        stay_status: 'ACTIVE',
      },
      transaction: t,
    });

    if (conflicting) {
      await t.rollback();
      return res.status(409).json({ success: false, message: `Unit is not available for the requested dates. Conflict on ${conflicting.stay_date}.` });
    }

    // Get booking channel
    const channel = await BookingChannel.findByPk(booking_channel_id);
    if (!channel) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Booking channel not found.' });
    }

    // Calculate amounts
    const nightCount = stayDates.length;
    let gross_room_amount = parseFloat(nightly_rate) * nightCount;
    let ota_fee_amount = 0;
    let net_revenue_amount = gross_room_amount;
    let reservation_status = 'RESERVED';

    // HOUSE_USE → 0
    if (channel.code === 'HOUSE_USE') {
      gross_room_amount = 0;
      ota_fee_amount = 0;
      net_revenue_amount = 0;
      reservation_status = 'HOUSE_USE';
    } else if (channel.channel_type === 'OTA') {
      ota_fee_amount = parseFloat((gross_room_amount * parseFloat(channel.default_fee_percentage) / 100).toFixed(2));
      net_revenue_amount = parseFloat((gross_room_amount - ota_fee_amount).toFixed(2));
    }

    const booking_code = await generateBookingCode();

    // Create reservation
    const reservation = await Reservation.create({
      booking_code,
      guest_id,
      booking_channel_id,
      reservation_status,
      gross_room_amount,
      ota_fee_amount,
      net_revenue_amount,
    }, { transaction: t });

    // Create stays
    const stayRecords = stayDates.map(date => ({
      reservation_id: reservation.id,
      unit_id,
      stay_date: date,
      nightly_rate: channel.code === 'HOUSE_USE' ? 0 : parseFloat(nightly_rate),
      stay_status: 'ACTIVE',
    }));

    await ReservationStay.bulkCreate(stayRecords, { transaction: t });

    await t.commit();

    // Reload with associations
    const result = await Reservation.findByPk(reservation.id, {
      include: [
        { model: Guest, as: 'guest' },
        { model: BookingChannel, as: 'bookingChannel' },
        { model: ReservationStay, as: 'stays', include: [{ model: Unit, as: 'unit' }] },
      ],
    });

    res.status(201).json({ success: true, data: result });
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

exports.checkIn = async (req, res, next) => {
  try {
    const reservation = await Reservation.findByPk(req.params.id);
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }
    if (reservation.reservation_status !== 'RESERVED') {
      return res.status(400).json({ success: false, message: `Cannot check in. Current status: ${reservation.reservation_status}` });
    }

    await reservation.update({ reservation_status: 'CHECKED_IN' });
    res.json({ success: true, data: reservation });
  } catch (error) {
    next(error);
  }
};

exports.checkOut = async (req, res, next) => {
  try {
    const reservation = await Reservation.findByPk(req.params.id);
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }
    if (reservation.reservation_status !== 'CHECKED_IN') {
      return res.status(400).json({ success: false, message: `Cannot check out. Current status: ${reservation.reservation_status}` });
    }

    await reservation.update({ reservation_status: 'CHECKED_OUT' });
    res.json({ success: true, data: reservation });
  } catch (error) {
    next(error);
  }
};

exports.cancel = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const reservation = await Reservation.findByPk(req.params.id, { transaction: t });
    if (!reservation) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }
    if (['CHECKED_OUT', 'CANCELLED'].includes(reservation.reservation_status)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: `Cannot cancel. Current status: ${reservation.reservation_status}` });
    }

    // Mark stays as released
    await ReservationStay.update(
      { stay_status: 'RELEASED_BY_CANCEL' },
      { where: { reservation_id: reservation.id, stay_status: 'ACTIVE' }, transaction: t }
    );

    await reservation.update({ reservation_status: 'CANCELLED' }, { transaction: t });
    await t.commit();

    res.json({ success: true, data: reservation });
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

exports.roomMove = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const new_unit_id = req.body.new_unit_id || req.body.unit_id;
    const move_from_date = req.body.move_from_date || req.body.from_date;
    const nightly_rate = req.body.new_nightly_rate !== undefined ? req.body.new_nightly_rate : req.body.nightly_rate;

    if (!new_unit_id || !move_from_date) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'new_unit_id and move_from_date are required.' });
    }

    const reservation = await Reservation.findByPk(id, {
      include: [
        { model: ReservationStay, as: 'stays', where: { stay_status: 'ACTIVE' } },
        { model: BookingChannel, as: 'bookingChannel' },
      ],
      transaction: t,
    });

    if (!reservation) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    if (!['RESERVED', 'CHECKED_IN'].includes(reservation.reservation_status)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: `Cannot move room. Current status: ${reservation.reservation_status}` });
    }

    // Validate new unit
    const newUnit = await Unit.findByPk(new_unit_id, { transaction: t });
    if (!newUnit) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'New unit not found.' });
    }

    // Mark old stays from move_from_date onward as MOVED_FROM
    const staysToMove = reservation.stays.filter(s => s.stay_date >= move_from_date);
    if (staysToMove.length === 0) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'No active stays found from the move date onward.' });
    }

    const moveDates = staysToMove.map(s => s.stay_date);

    // Check availability of new unit for those dates
    const conflicting = await ReservationStay.findOne({
      where: {
        unit_id: new_unit_id,
        stay_date: { [Op.in]: moveDates },
        stay_status: 'ACTIVE',
      },
      transaction: t,
    });

    if (conflicting) {
      await t.rollback();
      return res.status(409).json({ success: false, message: `New unit not available on ${conflicting.stay_date}.` });
    }

    // Mark old stays as MOVED_FROM
    await ReservationStay.update(
      { stay_status: 'MOVED_FROM' },
      {
        where: {
          reservation_id: reservation.id,
          stay_date: { [Op.in]: moveDates },
          stay_status: 'ACTIVE',
        },
        transaction: t,
      }
    );

    // Create new stays
    const rate = nightly_rate !== undefined ? parseFloat(nightly_rate) : parseFloat(staysToMove[0].nightly_rate);
    const newStays = moveDates.map(date => ({
      reservation_id: reservation.id,
      unit_id: new_unit_id,
      stay_date: date,
      nightly_rate: rate,
      stay_status: 'ACTIVE',
    }));
    await ReservationStay.bulkCreate(newStays, { transaction: t });

    // Recalculate gross amount from all ACTIVE stays
    const allActiveStays = await ReservationStay.findAll({
      where: { reservation_id: reservation.id, stay_status: 'ACTIVE' },
      transaction: t,
    });

    const gross_room_amount = allActiveStays.reduce((sum, s) => sum + parseFloat(s.nightly_rate), 0);
    let ota_fee_amount = 0;
    let net_revenue_amount = gross_room_amount;

    if (reservation.bookingChannel && reservation.bookingChannel.channel_type === 'OTA') {
      ota_fee_amount = parseFloat((gross_room_amount * parseFloat(reservation.bookingChannel.default_fee_percentage) / 100).toFixed(2));
      net_revenue_amount = parseFloat((gross_room_amount - ota_fee_amount).toFixed(2));
    }

    await reservation.update({ gross_room_amount, ota_fee_amount, net_revenue_amount }, { transaction: t });

    await t.commit();

    const result = await Reservation.findByPk(id, {
      include: [
        { model: Guest, as: 'guest' },
        { model: BookingChannel, as: 'bookingChannel' },
        { model: ReservationStay, as: 'stays', include: [{ model: Unit, as: 'unit' }] },
      ],
    });

    res.json({ success: true, data: result });
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

exports.addPenalty = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const penalty_type = req.body.penalty_type || req.body.type;
    const payment_method = req.body.payment_method;

    const penaltyConfig = {
      'ECI_30': { field: 'early_check_in_fee', defaultPct: 0.30, note: 'Early Check-In', target: 'first_night' },
      'ECI_50': { field: 'early_check_in_fee', defaultPct: 0.50, note: 'Early Check-In', target: 'first_night' },
      'LCO_30': { field: 'late_check_out_fee', defaultPct: 0.30, note: 'Late Check-Out', target: 'last_night' },
      'LCO_50': { field: 'late_check_out_fee', defaultPct: 0.50, note: 'Late Check-Out', target: 'last_night' },
    };

    if (!penalty_type || !penaltyConfig[penalty_type]) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Invalid penalty_type. Use ECI_30, ECI_50, LCO_30, or LCO_50.' });
    }

    const reservation = await Reservation.findByPk(id, {
      include: [
        { model: ReservationStay, as: 'stays', where: { stay_status: 'ACTIVE' }, required: false },
      ],
      transaction: t,
    });

    if (!reservation) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    const config = penaltyConfig[penalty_type];

    // Read dynamic percentage from system_settings if exists
    let percentage = config.defaultPct;
    try {
      const setting = await SystemSetting.findByPk(penalty_type, { transaction: t });
      if (setting && setting.setting_value) {
        const parsed = parseFloat(setting.setting_value);
        if (!isNaN(parsed) && parsed > 0) {
          percentage = parsed / 100;
        }
      }
    } catch (e) {
      console.warn('Could not read SystemSetting for penalty:', e.message);
    }

    // Blueprint: ECI is % of first night rate, LCO is % of last night rate
    let baseRate = 0;
    if (reservation.stays && reservation.stays.length > 0) {
      const sortedStays = [...reservation.stays].sort((a, b) => a.stay_date.localeCompare(b.stay_date));
      if (config.target === 'first_night') {
        baseRate = parseFloat(sortedStays[0].nightly_rate);
      } else {
        baseRate = parseFloat(sortedStays[sortedStays.length - 1].nightly_rate);
      }
    } else {
      baseRate = parseFloat(reservation.gross_room_amount);
    }

    const amount = parseFloat((baseRate * percentage).toFixed(2));

    // Update reservation fee field
    const updateData = {};
    updateData[config.field] = parseFloat(reservation[config.field] || 0) + amount;
    await reservation.update(updateData, { transaction: t });

    // Create transaction record
    await Transaction.create({
      reservation_id: reservation.id,
      user_id: req.user.id,
      transaction_type: 'PENALTY',
      amount,
      cash_flow_direction: 'CASH_IN',
      payment_method: payment_method || 'CASH',
      notes: `${config.note} (${(percentage * 100).toFixed(0)}%)`,
    }, { transaction: t });

    await t.commit();

    const result = await Reservation.findByPk(id, {
      include: [
        { model: Guest, as: 'guest' },
        { model: BookingChannel, as: 'bookingChannel' },
        { model: ReservationStay, as: 'stays', include: [{ model: Unit, as: 'unit' }] },
        { model: Transaction, as: 'transactions' },
      ],
    });
    res.json({ success: true, message: `Denda waktu berhasil ditambahkan: Rp ${amount.toLocaleString('id-ID')}`, data: result });
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

exports.adjustTime = exports.addPenalty;

exports.extendStay = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    let { additional_nights, new_check_out_date, nightly_rate, payment_method, notes } = req.body;

    const reservation = await Reservation.findByPk(id, {
      include: [
        { model: ReservationStay, as: 'stays', where: { stay_status: 'ACTIVE' } },
        { model: BookingChannel, as: 'bookingChannel' },
      ],
      transaction: t,
    });

    if (!reservation) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    if (!['RESERVED', 'CHECKED_IN'].includes(reservation.reservation_status)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: `Cannot extend reservation. Current status: ${reservation.reservation_status}` });
    }

    if (!reservation.stays || reservation.stays.length === 0) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'No active stays found for this reservation.' });
    }

    // Sort stays by date
    const sortedStays = [...reservation.stays].sort((a, b) => a.stay_date.localeCompare(b.stay_date));
    const lastStay = sortedStays[sortedStays.length - 1];
    const unit_id = lastStay.unit_id;
    const rate = nightly_rate !== undefined ? parseFloat(nightly_rate) : parseFloat(lastStay.nightly_rate);

    // Compute extension dates
    const extensionDates = [];
    const lastDate = new Date(lastStay.stay_date);

    if (additional_nights) {
      const count = parseInt(additional_nights, 10);
      for (let i = 1; i <= count; i++) {
        const nextDate = new Date(lastDate);
        nextDate.setDate(nextDate.getDate() + i);
        extensionDates.push(nextDate.toISOString().slice(0, 10));
      }
    } else if (new_check_out_date) {
      const targetEnd = new Date(new_check_out_date);
      let cur = new Date(lastDate);
      cur.setDate(cur.getDate() + 1);
      while (cur < targetEnd) {
        extensionDates.push(cur.toISOString().slice(0, 10));
        cur.setDate(cur.getDate() + 1);
      }
    }

    if (extensionDates.length === 0) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Invalid extension duration or new checkout date.' });
    }

    // Check availability
    const conflicting = await ReservationStay.findOne({
      where: {
        unit_id,
        stay_date: { [Op.in]: extensionDates },
        stay_status: 'ACTIVE',
      },
      transaction: t,
    });

    if (conflicting) {
      await t.rollback();
      return res.status(409).json({
        success: false,
        message: `Kamar tidak tersedia untuk tanggal perpanjangan. Bentrok pada tanggal ${conflicting.stay_date}.`,
      });
    }

    // Create extension stays
    const newStayRecords = extensionDates.map(d => ({
      reservation_id: reservation.id,
      unit_id,
      stay_date: d,
      nightly_rate: rate,
      is_extension_night: true,
      stay_status: 'ACTIVE',
    }));
    await ReservationStay.bulkCreate(newStayRecords, { transaction: t });

    // Recalculate gross and net
    const allActiveStays = await ReservationStay.findAll({
      where: { reservation_id: reservation.id, stay_status: 'ACTIVE' },
      transaction: t,
    });

    const gross_room_amount = allActiveStays.reduce((sum, s) => sum + parseFloat(s.nightly_rate), 0);
    let ota_fee_amount = 0;
    let net_revenue_amount = gross_room_amount;

    if (reservation.bookingChannel && reservation.bookingChannel.channel_type === 'OTA') {
      ota_fee_amount = parseFloat((gross_room_amount * parseFloat(reservation.bookingChannel.default_fee_percentage) / 100).toFixed(2));
      net_revenue_amount = parseFloat((gross_room_amount - ota_fee_amount).toFixed(2));
    }

    await reservation.update({ gross_room_amount, ota_fee_amount, net_revenue_amount }, { transaction: t });

    // If payment recorded for the extension
    const extensionAmount = extensionDates.length * rate;
    if (payment_method) {
      await Transaction.create({
        reservation_id: reservation.id,
        user_id: req.user.id,
        transaction_type: 'PAYMENT',
        amount: extensionAmount,
        cash_flow_direction: 'CASH_IN',
        payment_method: payment_method || 'CASH',
        notes: notes || `Perpanjangan inap (+${extensionDates.length} malam)`,
      }, { transaction: t });
    }

    await t.commit();

    const result = await Reservation.findByPk(id, {
      include: [
        { model: Guest, as: 'guest' },
        { model: BookingChannel, as: 'bookingChannel' },
        { model: ReservationStay, as: 'stays', include: [{ model: Unit, as: 'unit' }] },
        { model: Transaction, as: 'transactions' },
      ],
    });

    res.json({
      success: true,
      message: `Berhasil memperpanjang menginap sebanyak ${extensionDates.length} malam.`,
      data: result,
    });
  } catch (error) {
    await t.rollback();
    next(error);
  }
};
