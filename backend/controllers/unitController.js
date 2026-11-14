const { Unit } = require('../models');

exports.getAll = async (req, res, next) => {
  try {
    const units = await Unit.findAll({
      where: { parent_unit_id: null },
      include: [
        {
          model: Unit,
          as: 'beds',
          required: false,
        },
      ],
      order: [['unit_code', 'ASC'], [{ model: Unit, as: 'beds' }, 'unit_code', 'ASC']],
    });
    res.json({ success: true, data: units });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const unit = await Unit.findByPk(id, {
      include: [
        {
          model: Unit,
          as: 'beds',
          required: false,
        },
        {
          model: Unit,
          as: 'parentUnit',
          required: false,
        },
      ],
    });

    if (!unit) {
      return res.status(404).json({ success: false, message: 'Unit not found.' });
    }

    res.json({ success: true, data: unit });
  } catch (error) {
    next(error);
  }
};
