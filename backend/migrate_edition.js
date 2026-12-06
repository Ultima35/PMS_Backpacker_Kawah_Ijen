const bcrypt = require('bcryptjs');
const sequelize = require('./config/database');

async function migrate() {
  try {
    await sequelize.authenticate();
    console.log('✅ Connected to MySQL database.');

    // 1. Create system_settings table if it doesn't exist
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        setting_key VARCHAR(50) PRIMARY KEY,
        setting_value VARCHAR(255) NOT NULL,
        description VARCHAR(255) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('✅ Table system_settings checked/created.');

    // 2. Add base_price to units if not present
    const [unitCols] = await sequelize.query(`
      SHOW COLUMNS FROM units LIKE 'base_price';
    `);
    if (unitCols.length === 0) {
      await sequelize.query(`
        ALTER TABLE units ADD COLUMN base_price DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER parent_unit_id;
      `);
      console.log('✅ Added base_price column to units.');
    } else {
      console.log('ℹ️ Column base_price already exists in units.');
    }

    // 3. Add is_extension_night to reservation_stays if not present
    const [stayCols] = await sequelize.query(`
      SHOW COLUMNS FROM reservation_stays LIKE 'is_extension_night';
    `);
    if (stayCols.length === 0) {
      await sequelize.query(`
        ALTER TABLE reservation_stays ADD COLUMN is_extension_night BOOLEAN NOT NULL DEFAULT FALSE AFTER nightly_rate;
      `);
      console.log('✅ Added is_extension_night column to reservation_stays.');
    } else {
      console.log('ℹ️ Column is_extension_night already exists in reservation_stays.');
    }

    // 4. Update transactions ENUM to ensure REFUND_OUT, OPERATIONAL_EXPENSE, TRANSFER_BCA, OTA_SETTLEMENT are supported
    try {
      await sequelize.query(`
        ALTER TABLE transactions 
        MODIFY COLUMN transaction_type ENUM('PAYMENT', 'REFUND', 'REFUND_OUT', 'ADD_ON', 'PENALTY', 'OPERATIONAL_EXPENSE') NOT NULL;
      `);
      await sequelize.query(`
        ALTER TABLE transactions 
        MODIFY COLUMN payment_method ENUM('CASH', 'TRANSFER', 'TRANSFER_BCA', 'QRIS', 'OTA_VCC', 'OTA_SETTLEMENT') NOT NULL;
      `);
      console.log('✅ Updated transactions enum types.');
    } catch (e) {
      console.log('ℹ️ Notice updating transactions enum:', e.message);
    }

    // 5. Seed / update system_settings
    const defaultSettings = [
      { key: 'ECI_30', value: '30', desc: 'Early Check-In Tier 1 (%)' },
      { key: 'ECI_50', value: '50', desc: 'Early Check-In Tier 2 (%)' },
      { key: 'LCO_30', value: '30', desc: 'Late Check-Out Tier 1 (%)' },
      { key: 'LCO_50', value: '50', desc: 'Late Check-Out Tier 2 (%)' },
      { key: 'PROPERTY_NAME', value: 'Backpacker Kawah Ijen Homestay & Dormitory', desc: 'Nama Penginapan' },
      { key: 'STANDARD_CHECK_IN', value: '14:00', desc: 'Waktu Standar Check-In' },
      { key: 'STANDARD_CHECK_OUT', value: '12:00', desc: 'Waktu Standar Check-Out' },
    ];

    for (const s of defaultSettings) {
      await sequelize.query(`
        INSERT INTO system_settings (setting_key, setting_value, description)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), description = VALUES(description);
      `, { replacements: [s.key, s.value, s.desc] });
    }
    console.log('✅ system_settings seeded.');

    // 6. Update units names & base prices
    // Remove or delete Room 105 if exists or closed
    await sequelize.query(`UPDATE units SET status = 'CLOSED' WHERE unit_code = '105'`);

    // Private rooms
    const privatePrices = [
      { code: '103', price: 250000, name: 'Kamar 103 (Twin AC)' },
      { code: '104', price: 200000, name: 'Kamar 104 (Standard)' },
      { code: '201', price: 180000, name: 'Kamar 201 (Balcony)' },
      { code: '202', price: 150000, name: 'Kamar 202 (Fan)' },
      { code: '203', price: 150000, name: 'Kamar 203 (Fan)' },
      { code: '204', price: 150000, name: 'Kamar 204 (Fan)' },
    ];

    for (const r of privatePrices) {
      await sequelize.query(`
        UPDATE units SET base_price = ?, unit_name = ? WHERE unit_code = ?;
      `, { replacements: [r.price, r.name, r.code] });
    }

    // Rename dorm beds to 101-A..D and 102-A..D
    const bedRenames = [
      { oldCode: 'DORM-FEMALE-B1', newCode: '101-A', newName: 'Dorm 101 - Bed A', price: 100000 },
      { oldCode: 'DORM-FEMALE-B2', newCode: '101-B', newName: 'Dorm 101 - Bed B', price: 100000 },
      { oldCode: 'DORM-FEMALE-B3', newCode: '101-C', newName: 'Dorm 101 - Bed C', price: 100000 },
      { oldCode: 'DORM-FEMALE-B4', newCode: '101-D', newName: 'Dorm 101 - Bed D', price: 100000 },
      { oldCode: 'DORM-MALE-B1', newCode: '102-A', newName: 'Dorm 102 - Bed A', price: 100000 },
      { oldCode: 'DORM-MALE-B2', newCode: '102-B', newName: 'Dorm 102 - Bed B', price: 100000 },
      { oldCode: 'DORM-MALE-B3', newCode: '102-C', newName: 'Dorm 102 - Bed C', price: 100000 },
      { oldCode: 'DORM-MALE-B4', newCode: '102-D', newName: 'Dorm 102 - Bed D', price: 100000 },
    ];

    for (const b of bedRenames) {
      // Check if oldCode exists, or if newCode already exists
      await sequelize.query(`
        UPDATE units 
        SET unit_code = ?, unit_name = ?, base_price = ?
        WHERE unit_code = ? OR unit_code = ?;
      `, { replacements: [b.newCode, b.newName, b.price, b.oldCode, b.newCode] });
    }
    console.log('✅ Unit base prices and dorm bed codes updated.');

    // 7. Update Admin user password to password123
    const passwordHash = await bcrypt.hash('password123', 10);
    await sequelize.query(`
      UPDATE users 
      SET password_hash = ?
      WHERE username = 'admin';
    `, { replacements: [passwordHash] });
    console.log('✅ Admin user password updated to "password123".');

    // Also ensure staff password is staff123
    const staffHash = await bcrypt.hash('staff123', 10);
    await sequelize.query(`
      UPDATE users 
      SET password_hash = ?
      WHERE username = 'staff';
    `, { replacements: [staffHash] });

    console.log('🎉 Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  }
}

migrate();
