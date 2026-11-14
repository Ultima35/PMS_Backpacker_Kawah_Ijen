const { BookingChannel } = require('../models');

exports.getAll = async (req, res, next) => {
  try {
    const channels = await BookingChannel.findAll({ order: [['id', 'ASC']] });
    res.json({ success: true, data: channels });
  } catch (error) {
    next(error);
  }
};
