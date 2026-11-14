const { Op } = require('sequelize');
const { Unit, ReservationStay, Reservation, Guest, BookingChannel } = require('../models');

exports.getAvailability = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({ success: false, message: 'start_date and end_date are required.' });
    }

    // Get all bookable units (DORM_BED and PRIVATE_ROOM only, not DORM_ROOM container)
    const bookableUnits = await Unit.findAll({
      where: {
        unit_category: { [Op.in]: ['PRIVATE_ROOM', 'DORM_BED'] },
        status: 'AVAILABLE',
      },
      include: [{ model: Unit, as: 'parentUnit', required: false }],
      order: [['unit_code', 'ASC']],
    });

    // Generate date range (inclusive of start and end)
    const dates = [];
    const current = new Date(start_date);
    const end = new Date(end_date);
    while (current <= end) {
      dates.push(current.toISOString().slice(0, 10));
      current.setDate(current.getDate() + 1);
    }

    // Get all active stays in this range with full reservation and guest details
    const stays = await ReservationStay.findAll({
      where: {
        stay_date: { [Op.in]: dates },
        stay_status: 'ACTIVE',
      },
      include: [
        {
          model: Reservation,
          as: 'reservation',
          include: [
            { model: Guest, as: 'guest' },
            { model: BookingChannel, as: 'bookingChannel' },
          ],
        },
      ],
    });

    // Map each unit to its stays list and occupancy status
    const availabilityList = bookableUnits.map((unit) => {
      const unitStays = stays.filter((s) => s.unit_id === unit.id);
      return {
        unit_id: unit.id,
        unit: unit,
        unit_code: unit.unit_code,
        unit_name: unit.unit_name,
        room_type_label: unit.room_type_label,
        unit_category: unit.unit_category,
        gender_policy: unit.gender_policy,
        stays: unitStays,
      };
    });

    // Return format supporting both array directly or nested data/units
    res.json({
      success: true,
      data: availabilityList,
      units: availabilityList,
      dates,
    });
  } catch (error) {
    next(error);
  }
};
