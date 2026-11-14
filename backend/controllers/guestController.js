const { Guest } = require('../models');
const { Op } = require('sequelize');
const { body, validationResult } = require('express-validator');

exports.validateGuest = [
  body('full_name').notEmpty().withMessage('Full name is required.'),
];

exports.getAll = async (req, res, next) => {
  try {
    const { search } = req.query;
    const where = {};

    if (search) {
      where[Op.or] = [
        { full_name: { [Op.like]: `%${search}%` } },
        { phone_whatsapp: { [Op.like]: `%${search}%` } },
        { identity_number: { [Op.like]: `%${search}%` } },
      ];
    }

    const guests = await Guest.findAll({ where, order: [['id', 'DESC']], limit: 100 });
    res.json({ success: true, data: guests });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const guest = await Guest.findByPk(req.params.id);
    if (!guest) {
      return res.status(404).json({ success: false, message: 'Guest not found.' });
    }
    res.json({ success: true, data: guest });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { full_name, gender, phone_whatsapp, identity_type, identity_number } = req.body;
    const guest = await Guest.create({ full_name, gender, phone_whatsapp, identity_type, identity_number });
    res.status(201).json({ success: true, data: guest });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const guest = await Guest.findByPk(req.params.id);
    if (!guest) {
      return res.status(404).json({ success: false, message: 'Guest not found.' });
    }

    const { full_name, gender, phone_whatsapp, identity_type, identity_number } = req.body;
    await guest.update({ full_name, gender, phone_whatsapp, identity_type, identity_number });
    res.json({ success: true, data: guest });
  } catch (error) {
    next(error);
  }
};
