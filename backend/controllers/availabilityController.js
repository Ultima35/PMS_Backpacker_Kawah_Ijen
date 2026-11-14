const { Op } = require('sequelize');
const { Unit, ReservationStay } = require('../models');

exports.getAvailability = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({ success: false, message: 'start_date and end_date are required.' });
    }

    // Get all bookable units (DORM_BED and PRIVATE_ROOM only, not DORM_ROOM parent)
    const bookableUnits = await Unit.findAll({
      where: {
        unit_category: { [Op.in]: ['PRIVATE_ROOM', 'DORM_BED'] },
        status: 'AVAILABLE',
      },
      include: [{ model: Unit, as: 'parentUnit', required: false }],
      order: [['unit_code', 'ASC']],
    });

    // Generate date range
    const dates = [];
    const current = new Date(start_date);
    const end = new Date(end_date);
    while (current < end) {
      dates.push(current.toISOString().slice(0, 10));
      current.setDate(current.getDate() + 1);
    }

    // Get all active stays in this range
    const occupiedStays = await ReservationStay.findAll({
      where: {
        stay_date: { [Op.in]: dates },
        stay_status: 'ACTIVE',
      },
      attributes: ['unit_id', 'stay_date'],
    });

    // Build occupied set
    const occupiedSet = new Set();
    occupiedStays.forEach(s => {
      occupiedSet.add(`${s.unit_id}-${s.stay_date}`);
    });

    // Build availability matrix
    const availability = bookableUnits.map(unit => {
      const unitAvailability = {};
      dates.forEach(date => {
        unitAvailability[date] = !occupiedSet.has(`${unit.id}-${date}`);
      });

      return {
        unit_id: unit.id,
        unit_code: unit.unit_code,
        unit_name: unit.unit_name,
        unit_category: unit.unit_category,
        gender_policy: unit.gender_policy,
        parent_unit: unit.parentUnit ? { id: unit.parentUnit.id, unit_code: unit.parentUnit.unit_code } : null,
        dates: unitAvailability,
      };
    });

    res.json({ success: true, data: { dates, units: availability } });
  } catch (error) {
    next(error);
  }
};
