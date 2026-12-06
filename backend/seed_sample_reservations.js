const { sequelize, User, BookingChannel, Unit, Guest, Reservation, ReservationStay, Transaction } = require('./models');

async function seedSampleData() {
  try {
    await sequelize.authenticate();
    console.log('Seeding rich sample data for dashboard & tape chart...');

    const admin = await User.findOne({ where: { username: 'admin' } });
    const channels = await BookingChannel.findAll();
    const chMap = {};
    channels.forEach(c => { chMap[c.code] = c; });

    // Create guests
    const guestsData = [
      { full_name: 'Sarah Jenkins', gender: 'FEMALE', phone_whatsapp: '081234567801', id_card_number: 'ID-PASSPORT-01' },
      { full_name: 'Marco Rossi', gender: 'MALE', phone_whatsapp: '081234567802', id_card_number: 'ID-PASSPORT-02' },
      { full_name: 'Ahmad Fauzi', gender: 'MALE', phone_whatsapp: '081234567803', id_card_number: '350901230001' },
      { full_name: 'Jessica Wong', gender: 'FEMALE', phone_whatsapp: '081234567804', id_card_number: 'ID-PASSPORT-04' },
      { full_name: 'Bambang Supriyanto', gender: 'MALE', phone_whatsapp: '081234567805', id_card_number: '350901230005' },
    ];

    const guests = [];
    for (const g of guestsData) {
      const [guest] = await Guest.findOrCreate({ where: { phone_whatsapp: g.phone_whatsapp }, defaults: g });
      guests.push(guest);
    }

    const units = await Unit.findAll();
    const unitMap = {};
    units.forEach(u => { unitMap[u.unit_code] = u; });

    const today = new Date();
    const formatDate = (d) => d.toISOString().slice(0, 10);

    const getDates = (daysOffset, length) => {
      const dates = [];
      for (let i = 0; i < length; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() + daysOffset + i);
        dates.push(formatDate(d));
      }
      return dates;
    };

    // Sample bookings:
    // 1. In-house guest in Room 103 (Twin AC) - Traveloka
    const r1Dates = getDates(-1, 3); // yesterday to tomorrow
    const u103 = unitMap['103'] || unitMap['RM-103'];
    if (u103) {
      const gross = 250000 * 3;
      const fee = gross * 0.17;
      const res1 = await Reservation.create({
        booking_code: `BK-${formatDate(today).replace(/-/g, '')}-0010`,
        guest_id: guests[0].id,
        booking_channel_id: chMap['TRAVELOKA'].id,
        reservation_status: 'CHECKED_IN',
        gross_room_amount: gross,
        ota_fee_amount: fee,
        net_revenue_amount: gross - fee,
        payment_status: 'PAID',
      });
      for (const d of r1Dates) {
        await ReservationStay.create({ reservation_id: res1.id, unit_id: u103.id, stay_date: d, nightly_rate: 250000, stay_status: 'ACTIVE' });
      }
      await Transaction.create({
        reservation_id: res1.id,
        user_id: admin.id,
        transaction_type: 'PAYMENT',
        amount: gross,
        cash_flow_direction: 'CASH_IN',
        payment_method: 'OTA_SETTLEMENT',
        notes: 'Pelunasan Traveloka VCC',
      });
    }

    // 2. In-house guest in Female Dorm 101-A - WhatsApp (Direct)
    const u101A = unitMap['101-A'] || unitMap['BD-101-1'];
    if (u101A) {
      const r2Dates = getDates(0, 2); // today & tomorrow
      const gross = 100000 * 2;
      const res2 = await Reservation.create({
        booking_code: `BK-${formatDate(today).replace(/-/g, '')}-0011`,
        guest_id: guests[3].id, // Jessica (Female)
        booking_channel_id: chMap['WHATSAPP'].id,
        reservation_status: 'CHECKED_IN',
        gross_room_amount: gross,
        ota_fee_amount: 0,
        net_revenue_amount: gross,
        payment_status: 'PAID',
      });
      for (const d of r2Dates) {
        await ReservationStay.create({ reservation_id: res2.id, unit_id: u101A.id, stay_date: d, nightly_rate: 100000, stay_status: 'ACTIVE' });
      }
      await Transaction.create({
        reservation_id: res2.id,
        user_id: admin.id,
        transaction_type: 'PAYMENT',
        amount: gross,
        cash_flow_direction: 'CASH_IN',
        payment_method: 'TRANSFER_BCA',
        notes: 'Transfer BCA Direct',
      });
    }

    // 3. Upcoming booking in Room 201 (Balcony) - Booking.com
    const u201 = unitMap['201'] || unitMap['RM-201'];
    if (u201) {
      const r3Dates = getDates(2, 2);
      const gross = 180000 * 2;
      const fee = gross * 0.15;
      const res3 = await Reservation.create({
        booking_code: `BK-${formatDate(today).replace(/-/g, '')}-0012`,
        guest_id: guests[1].id,
        booking_channel_id: chMap['BOOKING_COM'].id,
        reservation_status: 'RESERVED',
        gross_room_amount: gross,
        ota_fee_amount: fee,
        net_revenue_amount: gross - fee,
        payment_status: 'PAID',
      });
      for (const d of r3Dates) {
        await ReservationStay.create({ reservation_id: res3.id, unit_id: u201.id, stay_date: d, nightly_rate: 180000, stay_status: 'ACTIVE' });
      }
    }

    // 4. Sample Operational Expense (BOP)
    await Transaction.create({
      reservation_id: null,
      user_id: admin.id,
      transaction_type: 'OPERATIONAL_EXPENSE',
      amount: 150000,
      cash_flow_direction: 'CASH_OUT',
      payment_method: 'CASH',
      notes: 'Bahan pembersih, sabun cuci, & kopi sachet front desk',
    });

    console.log('✅ Rich sample data seeded successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding sample data:', err);
    process.exit(1);
  }
}

seedSampleData();
