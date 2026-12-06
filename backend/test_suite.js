const http = require('http');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const { sequelize } = require('./models');
const app = require('./server');

const TEST_PORT = 5055;
const baseUrl = `http://localhost:${TEST_PORT}/api`;
const v1Url = `http://localhost:${TEST_PORT}/api/v1`;

const results = [];
function assert(name, condition, details = '') {
  if (condition) {
    console.log(`  ✅ PASS: ${name}`);
    results.push({ name, pass: true });
  } else {
    console.error(`  ❌ FAIL: ${name} ${details ? `(${details})` : ''}`);
    results.push({ name, pass: false, details });
  }
}

async function runTests() {
  console.log('\n🚀 Starting PMS BKIHD Automated End-to-End System Test...\n');

  // Start Express server on port 5055
  const server = app.listen(TEST_PORT);
  await new Promise(resolve => setTimeout(resolve, 1000));

  const apiCall = async (urlPath, options = {}) => {
    const fullUrl = urlPath.startsWith('http') ? urlPath : `${baseUrl}${urlPath}`;
    const res = await fetch(fullUrl, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    let data = null;
    try { data = await res.json(); } catch {}
    return { status: res.status, ok: res.ok, data };
  };

  try {
    // Clean up test data from previous runs if any
    const { Reservation, ReservationStay, Guest, Transaction } = require('./models');
    await ReservationStay.destroy({ where: {} });
    await Transaction.destroy({ where: {} });
    await Reservation.destroy({ where: {} });

    let adminToken = '';
    let staffToken = '';
    let femaleGuestId = null;
    let maleGuestId = null;
    let dormFemaleBedId = null;
    let privateRoom103Id = null;
    let privateRoom104Id = null;
    let walkInChannelId = null;
    let travelokaChannelId = null;
    let testReservationId = null;

    // 1. Health check
    console.log('\n--- 1. Testing System Health ---');
    const hRes = await apiCall('/health');
    assert('Health Check Endpoint (/api/health)', hRes.status === 200 && hRes.data?.status === 'ok');

    const v1Health = await apiCall(`${v1Url}/health`);
    assert('Health Check Endpoint (/api/v1/health)', v1Health.status === 200 && v1Health.data?.status === 'ok');

    // 2. Authentication
    console.log('\n--- 2. Testing Authentication & JWT ---');
    const adminLogin = await apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'admin', password: 'password123' }),
    });
    assert('Admin Login with admin/password123', adminLogin.status === 200 && (adminLogin.data?.token || adminLogin.data?.data?.token));
    adminToken = adminLogin.data?.token || adminLogin.data?.data?.token;

    const staffLogin = await apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'staff', password: 'staff123' }),
    });
    assert('Staff Login with staff/staff123', staffLogin.status === 200 && (staffLogin.data?.token || staffLogin.data?.data?.token));
    staffToken = staffLogin.data?.token || staffLogin.data?.data?.token;

    const wrongLogin = await apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'admin', password: 'wrongpassword' }),
    });
    assert('Rejects invalid password with 401', wrongLogin.status === 401);

    // 3. Units & Master Data
    console.log('\n--- 3. Testing Units & Master Data ---');
    const unitsRes = await apiCall('/units', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert('Get Units Endpoint', unitsRes.status === 200);
    const units = unitsRes.data?.data || [];
    
    // Flatten units
    const flatUnits = [];
    units.forEach(u => {
      if (u.unit_category === 'PRIVATE_ROOM' || u.unit_category === 'DORM_BED') flatUnits.push(u);
      if (u.beds) u.beds.forEach(b => flatUnits.push(b));
    });

    const dormBedFemale = flatUnits.find(u => u.unit_category === 'DORM_BED' && u.gender_policy === 'FEMALE_ONLY');
    const room103 = flatUnits.find(u => u.unit_code === '103' || u.unit_code === 'RM-103');
    const room104 = flatUnits.find(u => u.unit_code === '104' || u.unit_code === 'RM-104');

    dormFemaleBedId = dormBedFemale?.id;
    privateRoom103Id = room103?.id;
    privateRoom104Id = room104?.id;

    assert('Verify 14 Bookable Units available', flatUnits.length === 14, `Found: ${flatUnits.length}`);
    assert('Verify Female Dorm Bed exists', !!dormFemaleBedId);
    assert('Verify Room 103 Twin AC exists', !!privateRoom103Id);

    const channelsRes = await apiCall('/booking-channels', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert('Get Booking Channels (6 Channels)', channelsRes.status === 200 && channelsRes.data?.data?.length === 6);
    const walkIn = channelsRes.data?.data?.find(c => c.code === 'WALK_IN');
    const traveloka = channelsRes.data?.data?.find(c => c.code === 'TRAVELOKA');
    walkInChannelId = walkIn?.id;
    travelokaChannelId = traveloka?.id;

    // 4. System Settings (New Antigravity Edition)
    console.log('\n--- 4. Testing System Settings API (/api/v1/settings) ---');
    const settingsGet = await apiCall(`${v1Url}/settings`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert('Get System Settings', settingsGet.status === 200 && settingsGet.data?.data?.settings?.ECI_30 === '30');

    // Admin updates setting
    const settingsPut = await apiCall(`${v1Url}/settings`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ ECI_30: '30', LCO_50: '50' }),
    });
    assert('Admin updates system_settings', settingsPut.status === 200);

    // Staff forbidden from updating settings
    const staffPutSetting = await apiCall(`${v1Url}/settings`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({ ECI_30: '40' }),
    });
    assert('RBAC: Staff forbidden from modifying settings (403)', staffPutSetting.status === 403);

    // 5. Guests
    console.log('\n--- 5. Testing Guest Management & Profiles ---');
    const fGuest = await apiCall('/guests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({
        full_name: 'Dewi Lestari',
        gender: 'FEMALE',
        phone_whatsapp: '081234567891',
        id_card_number: '3509012345670001',
      }),
    });
    assert('Create Female Guest', fGuest.status === 201);
    femaleGuestId = fGuest.data?.data?.id;

    const mGuest = await apiCall('/guests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({
        full_name: 'Budi Santoso',
        gender: 'MALE',
        phone_whatsapp: '081298765432',
        id_card_number: '3509012345670002',
      }),
    });
    assert('Create Male Guest', mGuest.status === 201);
    maleGuestId = mGuest.data?.data?.id;

    // 6. Reservation Creation & Gender Policy
    console.log('\n--- 6. Testing Reservation Creation & Business Rules ---');
    // Male guest booking Female dorm bed -> MUST REJECT 400
    const genderViolation = await apiCall('/reservations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({
        guest_id: maleGuestId,
        booking_channel_id: walkInChannelId,
        check_in_date: '2026-11-20',
        check_out_date: '2026-11-22',
        unit_id: dormFemaleBedId,
        nightly_rate: 100000,
      }),
    });
    assert('Dorm Gender Policy: Male guest rejected from Female dorm bed (400)', genderViolation.status === 400);

    // Female guest booking Female dorm bed -> MUST SUCCEED 201
    const validDormBooking = await apiCall('/reservations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({
        guest_id: femaleGuestId,
        booking_channel_id: walkInChannelId,
        check_in_date: '2026-11-20',
        check_out_date: '2026-11-22',
        unit_id: dormFemaleBedId,
        nightly_rate: 100000,
      }),
    });
    assert('Valid Female Dorm Reservation Created (2 nights = 200,000)', validDormBooking.status === 201 && validDormBooking.data?.data?.gross_room_amount == 200000);

    // Double booking same unit and date -> MUST REJECT 409
    const doubleBooking = await apiCall('/reservations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({
        guest_id: femaleGuestId,
        booking_channel_id: walkInChannelId,
        check_in_date: '2026-11-21',
        check_out_date: '2026-11-23',
        unit_id: dormFemaleBedId,
        nightly_rate: 100000,
      }),
    });
    assert('Double Booking Protection: Returns 409 Conflict', doubleBooking.status === 409);

    // Create Private Room Reservation
    const privateBooking = await apiCall('/reservations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({
        guest_id: maleGuestId,
        booking_channel_id: travelokaChannelId,
        check_in_date: '2026-11-25',
        check_out_date: '2026-11-27',
        unit_id: privateRoom103Id,
        nightly_rate: 250000,
      }),
    });
    assert('Create Private Room Reservation via Traveloka (17% fee applied)', privateBooking.status === 201);
    testReservationId = privateBooking.data?.data?.id;

    // Check financial calculation: 2 nights x 250,000 = 500,000 gross. 17% fee = 85,000. Net = 415,000.
    const resData = privateBooking.data?.data;
    assert('Financial Calculation: Gross = 500,000', parseFloat(resData?.gross_room_amount) === 500000);
    assert('Financial Calculation: OTA Fee (17%) = 85,000', parseFloat(resData?.ota_fee_amount) === 85000);
    assert('Financial Calculation: Net Revenue = 415,000', parseFloat(resData?.net_revenue_amount) === 415000);

    // 7. Time Adjustment (Early Check-In / Late Check-Out)
    console.log('\n--- 7. Testing Dynamic Time Adjustment (/adjust-time) ---');
    const adjustRes = await apiCall(`${v1Url}/reservations/${testReservationId}/adjust-time`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({ penalty_type: 'ECI_30', payment_method: 'CASH' }),
    });
    // ECI_30 on 250,000 nightly rate = 75,000 fee
    assert('Early Check-In 30% added (75,000 IDR)', adjustRes.status === 200 && parseFloat(adjustRes.data?.data?.early_check_in_fee) === 75000);

    // 8. Stay Extension (/extend)
    console.log('\n--- 8. Testing Stay Extension (/extend) ---');
    const extendRes = await apiCall(`${v1Url}/reservations/${testReservationId}/extend`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({ additional_nights: 1, payment_method: 'CASH' }),
    });
    assert('Extend stay by 1 additional night', extendRes.status === 200 && parseFloat(extendRes.data?.data?.gross_room_amount) === 750000);

    // 9. Check-in & Check-out lifecycle
    console.log('\n--- 9. Testing Check-In & Check-Out Lifecycle ---');
    const checkInRes = await apiCall(`/reservations/${testReservationId}/check-in`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert('Reservation Check-In', checkInRes.status === 200 && checkInRes.data?.data?.reservation_status === 'CHECKED_IN');

    // 10. Operational Expenses (BOP) & Financial Balancing
    console.log('\n--- 10. Testing Operational Expense & Cashier Balance ---');
    const bopTx = await apiCall('/transactions/expense', {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({
        amount: 50000,
        payment_method: 'CASH',
        notes: 'Beli galon air mineral & deterjen',
      }),
    });
    assert('Record Operational Expense (BOP)', bopTx.status === 201);

    // 11. Analytics Dashboard (/api/v1/analytics/dashboard)
    console.log('\n--- 11. Testing Analytics Dashboard API ---');
    const analyticsRes = await apiCall(`${v1Url}/analytics/dashboard`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert('Analytics Dashboard API returns 200', analyticsRes.status === 200);
    assert('Analytics includes KPIs', analyticsRes.data?.data?.kpis !== undefined);
    assert('Analytics includes 30-day Trend Data', Array.isArray(analyticsRes.data?.data?.trendData) && analyticsRes.data?.data?.trendData.length === 30);
    assert('Analytics includes Channel Distribution', Array.isArray(analyticsRes.data?.data?.channelDistribution));
    assert('Analytics includes Category Revenue (Private vs Dorm)', Array.isArray(analyticsRes.data?.data?.categoryRevenue));

    // Summary
    console.log('\n=========================================');
    const total = results.length;
    const passed = results.filter(r => r.pass).length;
    const failed = results.filter(r => !r.pass).length;
    console.log(`TEST SUMMARY: ${passed}/${total} PASSED, ${failed} FAILED`);
    console.log('=========================================\n');

    server.close();
    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    server.close();
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runTests();
