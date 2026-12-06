const { SystemSetting, Unit, BookingChannel } = require('../models');

// GET /api/v1/settings - Get all settings, units and booking channels
exports.getSettings = async (req, res, next) => {
  try {
    const settingsList = await SystemSetting.findAll();
    const settings = {};
    settingsList.forEach(s => {
      settings[s.setting_key] = s.setting_value;
    });

    const units = await Unit.findAll({
      order: [['unit_category', 'DESC'], ['unit_code', 'ASC']],
    });

    const channels = await BookingChannel.findAll({
      order: [['id', 'ASC']],
    });

    res.json({
      success: true,
      data: {
        settings,
        rawSettings: settingsList,
        units,
        channels,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/v1/settings - Update global settings (key-value pairs)
exports.updateSettings = async (req, res, next) => {
  try {
    const updates = req.body; // e.g. { ECI_30: '30', ECI_50: '50', LCO_30: '30', LCO_50: '50' }

    for (const [key, val] of Object.entries(updates)) {
      await SystemSetting.upsert({
        setting_key: key,
        setting_value: String(val),
      });
    }

    const settingsList = await SystemSetting.findAll();
    const settings = {};
    settingsList.forEach(s => {
      settings[s.setting_key] = s.setting_value;
    });

    res.json({
      success: true,
      message: 'System settings updated successfully.',
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/v1/settings/units/:id - Update unit base_price and/or status
exports.updateUnit = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { base_price, status, unit_name } = req.body;

    const unit = await Unit.findByPk(id);
    if (!unit) {
      return res.status(404).json({ success: false, message: 'Unit not found.' });
    }

    const updateData = {};
    if (base_price !== undefined) updateData.base_price = parseFloat(base_price);
    if (status) updateData.status = status;
    if (unit_name) updateData.unit_name = unit_name;

    await unit.update(updateData);

    res.json({
      success: true,
      message: `Unit ${unit.unit_code} updated successfully.`,
      data: unit,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/v1/settings/channels/:id - Update booking channel default_fee_percentage
exports.updateChannel = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { default_fee_percentage } = req.body;

    const channel = await BookingChannel.findByPk(id);
    if (!channel) {
      return res.status(404).json({ success: false, message: 'Booking channel not found.' });
    }

    // Direct and internal channels are locked to 0% fee
    if (channel.channel_type !== 'OTA') {
      return res.status(400).json({
        success: false,
        message: 'Direct and Internal channels must maintain a 0% commission fee.',
      });
    }

    if (default_fee_percentage !== undefined) {
      await channel.update({
        default_fee_percentage: parseFloat(default_fee_percentage),
      });
    }

    res.json({
      success: true,
      message: `Channel ${channel.name} fee percentage updated to ${channel.default_fee_percentage}%.`,
      data: channel,
    });
  } catch (error) {
    next(error);
  }
};
