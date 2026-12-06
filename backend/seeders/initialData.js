const bcrypt = require('bcryptjs');
const { User, BookingChannel, Unit, SystemSetting } = require('../models');

const seedInitialData = async () => {
  // ── Booking Channels ──
  const channelCount = await BookingChannel.count();
  if (channelCount === 0) {
    await BookingChannel.bulkCreate([
      { code: 'TRAVELOKA', name: 'Traveloka', channel_type: 'OTA', default_fee_percentage: 17.00 },
      { code: 'BOOKING_COM', name: 'Booking.com', channel_type: 'OTA', default_fee_percentage: 15.00 },
      { code: 'TIKET_COM', name: 'Tiket.com', channel_type: 'OTA', default_fee_percentage: 15.00 },
      { code: 'WHATSAPP', name: 'WhatsApp', channel_type: 'DIRECT', default_fee_percentage: 0.00 },
      { code: 'WALK_IN', name: 'Walk-In', channel_type: 'DIRECT', default_fee_percentage: 0.00 },
      { code: 'HOUSE_USE', name: 'House Use', channel_type: 'INTERNAL', default_fee_percentage: 0.00 },
    ]);
    console.log('✅ Booking channels seeded.');
  }

  // ── System Settings ──
  const settingsCount = await SystemSetting.count();
  if (settingsCount === 0) {
    await SystemSetting.bulkCreate([
      { setting_key: 'ECI_30', setting_value: '30', description: 'Early Check-In Tier 1 (%)' },
      { setting_key: 'ECI_50', setting_value: '50', description: 'Early Check-In Tier 2 (%)' },
      { setting_key: 'LCO_30', setting_value: '30', description: 'Late Check-Out Tier 1 (%)' },
      { setting_key: 'LCO_50', setting_value: '50', description: 'Late Check-Out Tier 2 (%)' },
      { setting_key: 'PROPERTY_NAME', setting_value: 'Backpacker Kawah Ijen Homestay & Dormitory', description: 'Nama Penginapan' },
      { setting_key: 'STANDARD_CHECK_IN', setting_value: '14:00', description: 'Waktu Standar Check-In' },
      { setting_key: 'STANDARD_CHECK_OUT', setting_value: '12:00', description: 'Waktu Standar Check-Out' },
    ]);
    console.log('✅ System settings seeded.');
  }

  // ── Units ──
  const unitCount = await Unit.count();
  if (unitCount === 0) {
    // Dorm 101 - Female Only
    const dorm101 = await Unit.create({
      unit_code: 'RM-101', unit_name: 'Dorm 101 (Female)', room_type_label: 'Dormitory Female',
      unit_category: 'DORM_ROOM', gender_policy: 'FEMALE_ONLY', parent_unit_id: null, base_price: 100000,
    });
    for (const bed of ['A', 'B', 'C', 'D']) {
      await Unit.create({
        unit_code: `101-${bed}`, unit_name: `Dorm 101 - Bed ${bed}`, room_type_label: 'Dormitory Bed Female',
        unit_category: 'DORM_BED', gender_policy: 'FEMALE_ONLY', parent_unit_id: dorm101.id, base_price: 100000,
      });
    }

    // Dorm 102 - Male Only
    const dorm102 = await Unit.create({
      unit_code: 'RM-102', unit_name: 'Dorm 102 (Male)', room_type_label: 'Dormitory Male',
      unit_category: 'DORM_ROOM', gender_policy: 'MALE_ONLY', parent_unit_id: null, base_price: 100000,
    });
    for (const bed of ['A', 'B', 'C', 'D']) {
      await Unit.create({
        unit_code: `102-${bed}`, unit_name: `Dorm 102 - Bed ${bed}`, room_type_label: 'Dormitory Bed Male',
        unit_category: 'DORM_BED', gender_policy: 'MALE_ONLY', parent_unit_id: dorm102.id, base_price: 100000,
      });
    }

    // Private Rooms - Ground Floor
    await Unit.create({
      unit_code: '103', unit_name: 'Kamar 103 (Twin AC)', room_type_label: 'Twin AC',
      unit_category: 'PRIVATE_ROOM', gender_policy: 'MIXED', parent_unit_id: null, base_price: 250000,
    });
    await Unit.create({
      unit_code: '104', unit_name: 'Kamar 104 (Standard)', room_type_label: 'Standard',
      unit_category: 'PRIVATE_ROOM', gender_policy: 'MIXED', parent_unit_id: null, base_price: 200000,
    });

    // Private Rooms - Upper Floor
    await Unit.create({
      unit_code: '201', unit_name: 'Kamar 201 (Balcony)', room_type_label: 'Basic Fan Balcony',
      unit_category: 'PRIVATE_ROOM', gender_policy: 'MIXED', parent_unit_id: null, base_price: 180000,
    });
    await Unit.create({
      unit_code: '202', unit_name: 'Kamar 202 (Fan)', room_type_label: 'Basic Fan',
      unit_category: 'PRIVATE_ROOM', gender_policy: 'MIXED', parent_unit_id: null, base_price: 150000,
    });
    await Unit.create({
      unit_code: '203', unit_name: 'Kamar 203 (Fan)', room_type_label: 'Basic Fan',
      unit_category: 'PRIVATE_ROOM', gender_policy: 'MIXED', parent_unit_id: null, base_price: 150000,
    });
    await Unit.create({
      unit_code: '204', unit_name: 'Kamar 204 (Fan)', room_type_label: 'Basic Fan',
      unit_category: 'PRIVATE_ROOM', gender_policy: 'MIXED', parent_unit_id: null, base_price: 150000,
    });

    console.log('✅ Units seeded (14 total: 2 dorm rooms + 8 beds + 6 private rooms). No room 105.');
  }

  // ── Users ──
  const userCount = await User.count();
  if (userCount === 0) {
    const salt = await bcrypt.genSalt(10);
    const adminHash = await bcrypt.hash('password123', salt);
    const staffHash = await bcrypt.hash('staff123', salt);

    await User.bulkCreate([
      { name: 'Super Admin', username: 'admin', password_hash: adminHash, role: 'ADMIN', is_active: true },
      { name: 'Staff User', username: 'staff', password_hash: staffHash, role: 'STAFF', is_active: true },
    ]);
    console.log('✅ Users seeded (admin & staff).');
  }
};

module.exports = seedInitialData;
