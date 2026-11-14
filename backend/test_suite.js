const http = require('http');
require('dotenv').config();
const { sequelize } = require('./models');

// We use native fetch (available in Node 18+)
const API_BASE = 'http://localhost:5055/api';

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

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  console.log('\n🚀 Starting PMS BKIHD Automated End-to-End System Test...\n');

  // Start Express app on port 5055 to avoid any conflict
  const app = require('./server');
  // Note: server.js already calls startServer on PORT. Let's make sure it's up.
  await new Promise(resolve => setTimeout(resolve, 2000));

  let adminToken = '';
  let staffToken = '';
  let femaleGuestId = null;
  let maleGuestId = null;
  let dormFemaleBedId = null;
  let privateRoom103Id = null;
  let privateRoom104Id = null;
  let walkInChannelId = null;
  let testReservationId = null;
  let testTransactionId = null;

  // 1. Health check
  console.log('\n--- 1. Testing System Health ---');
  const health = await fetch('http://localhost:5000/api/health').catch(() => null);
  const healthPort = health && health.ok ? 5000 : 5055;
  const baseUrl = `http://localhost:${healthPort}/api`;
  console.log(`Using server on port: ${healthPort}`);

  const hRes = await fetch(`${baseUrl}/health`).then(r => r.json());
  assert('Health Check Endpoint', hRes.status === 'ok');

  // Helper for requests
  const apiCall = async (path, options = {}) => {
    const res = await fetch(`${baseUrl}${path}`, {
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

  // 2. Authentication
  console.log('\n--- 2. Testing Authentication & JWT ---');
  const adminLogin = await apiCall('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'admin', password: 'admin123' }),
  });
  assert('Admin Login with admin/admin123', adminLogin.status === 200 && (adminLogin.data?.token || adminLogin.data?.data?.token));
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
  console.log('\n--- 3. Testing Units & Channels Master Data ---');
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
  const dormBedMale = flatUnits.find(u => u.unit_category === 'DORM_BED' && u.gender_policy === 'MALE_ONLY');
  const room103 = flatUnits.find(u => u.unit_code === 'RM-103');
  const room104 = flatUnits.find(u => u.unit_code === 'RM-104');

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
  walkInChannelId = walkIn?.id;

  // 4. Availability / Tape Chart Matrix
  console.log('\n--- 4. Testing Tape Chart / Availability Matrix ---');
  const availRes = await apiCall('/availability?start_date=2026-11-14&end_date=2026-11-20', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert('Availability Endpoint returns 200', availRes.status === 200);
  const availData = availRes.data?.data || availRes.data?.units || [];
  assert('Availability data is iterable array', Array.isArray(availData), `Type: ${typeof availData}`);

  // 5. Guests Management
  console.log('\n--- 5. Testing Guest Management ---');
  const femaleGuest = await apiCall('/guests', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({
      full_name: 'Jessica Davis',
      gender: 'FEMALE',
      phone_whatsapp: '081234567890',
      identity_type: 'PASSPORT',
      identity_number: 'A12345678',
    }),
  });
  assert('Create Female Guest', femaleGuest.status === 201);
  femaleGuestId = femaleGuest.data?.data?.id;

  const maleGuest = await apiCall('/guests', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({
      full_name: 'John Smith',
      gender: 'MALE',
      phone_whatsapp: '081298765432',
      identity_type: 'KTP',
      identity_number: '3501234567890001',
    }),
  });
  assert('Create Male Guest', maleGuest.status === 201);
  maleGuestId = maleGuest.data?.data?.id;

  // 6. Business Rule: Dorm Gender Validation
  console.log('\n--- 6. Testing Dormitory Gender Policy Validation ---');
  const invalidGenderBooking = await apiCall('/reservations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({
      guest_id: maleGuestId, // Male guest trying to book female dorm bed
      booking_channel_id: walkInChannelId,
      unit_id: dormFemaleBedId,
      check_in_date: '2026-11-20',
      check_out_date: '2026-11-22',
      nightly_rate: 100000,
    }),
  });
  assert('Reject Male Guest booking Female Dorm Bed (400)', invalidGenderBooking.status === 400);

  // 7. Create Valid Reservation
  console.log('\n--- 7. Testing Reservation Flow ---');
  const validRes = await apiCall('/reservations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({
      guest_id: femaleGuestId,
      booking_channel_id: walkInChannelId,
      unit_id: privateRoom103Id,
      check_in_date: '2026-11-20',
      check_out_date: '2026-11-23', // 3 nights
      nightly_rate: 200000,
    }),
  });
  assert('Create Valid Reservation (3 nights @ 200k = 600k)', validRes.status === 201);
  testReservationId = validRes.data?.data?.id;
  assert('Gross amount calculated accurately (600,000)', parseFloat(validRes.data?.data?.gross_room_amount) === 600000);

  // 8. Check-In
  console.log('\n--- 8. Testing Check-In & Check-Out ---');
  const checkInRes = await apiCall(`/reservations/${testReservationId}/check-in`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${staffToken}` },
  });
  assert('Check-In Guest (Status -> CHECKED_IN)', checkInRes.status === 200 && checkInRes.data?.data?.reservation_status === 'CHECKED_IN');

  // 9. Early Check-In (ECI 30%)
  console.log('\n--- 9. Testing Early Check-In (ECI 30%) ---');
  const eciRes = await apiCall(`/reservations/${testReservationId}/penalty`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ type: 'ECI_30', payment_method: 'CASH' }),
  });
  assert('Add ECI 30% Penalty Fee (30% of 200k = 60,000)', eciRes.status === 200 && parseFloat(eciRes.data?.data?.early_check_in_fee) === 60000);

  // 10. Room Move (Pindah Kamar from 103 to 104)
  console.log('\n--- 10. Testing Room Move (Pindah Kamar) ---');
  const moveRes = await apiCall(`/reservations/${testReservationId}/room-move`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({
      new_unit_id: privateRoom104Id,
      from_date: '2026-11-21',
      new_nightly_rate: 250000, // Upgraded rate
    }),
  });
  assert('Room Move from 103 to 104 with single invoice', moveRes.status === 200);

  // 11. Cashier & Transactions
  console.log('\n--- 11. Testing Cashier & Jurnal Transaksi ---');
  const payRes = await apiCall('/transactions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({
      reservation_id: testReservationId,
      transaction_type: 'PAYMENT',
      amount: 700000,
      cash_flow_direction: 'CASH_IN',
      payment_method: 'CASH',
      notes: 'Pelunasan kamar',
    }),
  });
  assert('Record Payment Transaction', payRes.status === 201);
  testTransactionId = payRes.data?.data?.id;

  // 12. RBAC Security Testing
  console.log('\n--- 12. Testing Role-Based Access Control (RBAC) ---');
  // Staff tries to delete transaction -> Must fail 403
  const staffDeleteRes = await apiCall(`/transactions/${testTransactionId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${staffToken}` },
  });
  assert('RBAC: Staff is FORBIDDEN from deleting transactions (403)', staffDeleteRes.status === 403);

  // Staff tries to view revenue profit report -> Must fail 403
  const staffRevenueRes = await apiCall('/reports/revenue?start_date=2026-11-01&end_date=2026-11-30', {
    headers: { Authorization: `Bearer ${staffToken}` },
  });
  assert('RBAC: Staff is FORBIDDEN from viewing net revenue / profit report (403)', staffRevenueRes.status === 403);

  // Admin views revenue report -> Must succeed 200
  const adminRevenueRes = await apiCall('/reports/revenue?start_date=2026-11-01&end_date=2026-11-30', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert('RBAC: Admin CAN view net revenue & profit report (200)', adminRevenueRes.status === 200);

  // 13. Reports: Daily Cash & Occupancy
  console.log('\n--- 13. Testing Reports API ---');
  const today = new Date().toISOString().slice(0, 10);
  const dailyCashRes = await apiCall(`/reports/daily-cash?date=${today}`, {
    headers: { Authorization: `Bearer ${staffToken}` },
  });
  assert('Daily Cash Report accessible by Staff', dailyCashRes.status === 200 && dailyCashRes.data?.data?.total_cash_in > 0);

  const occRes = await apiCall(`/reports/occupancy?start_date=${today}&end_date=${today}`, {
    headers: { Authorization: `Bearer ${staffToken}` },
  });
  assert('Occupancy Report returns valid rate', occRes.status === 200 && occRes.data?.data?.total_bookable_units === 14);

  // Summary
  console.log('\n=========================================');
  const total = results.length;
  const passed = results.filter(r => r.pass).length;
  const failed = results.filter(r => !r.pass).length;
  console.log(`TEST SUMMARY: ${passed}/${total} PASSED, ${failed} FAILED`);
  console.log('=========================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
