const { Op, fn, col, literal } = require('sequelize');
const { Reservation, ReservationStay, Unit, BookingChannel, Transaction, Guest } = require('../models');

exports.getDashboardAnalytics = async (req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    // 1. Total available sellable units (Dorm beds + Private rooms)
    const sellableUnits = await Unit.findAll({
      where: {
        unit_category: { [Op.in]: ['PRIVATE_ROOM', 'DORM_BED'] },
        status: 'AVAILABLE',
      },
    });
    const totalCapacity = sellableUnits.length || 14;

    // 2. Active stays today
    const staysToday = await ReservationStay.findAll({
      where: {
        stay_date: today,
        stay_status: 'ACTIVE',
      },
      include: [
        {
          model: Reservation,
          as: 'reservation',
          where: {
            reservation_status: { [Op.in]: ['RESERVED', 'CHECKED_IN'] },
          },
        },
      ],
    });
    const occupiedToday = staysToday.length;
    const occupancyRateToday = totalCapacity > 0 ? parseFloat(((occupiedToday / totalCapacity) * 100).toFixed(1)) : 0;

    // 3. Financial Metrics (Total Net Revenue & BOP & NOI)
    const reservations = await Reservation.findAll({
      where: {
        reservation_status: { [Op.ne]: 'CANCELLED' },
      },
    });

    const totalGrossRevenue = reservations.reduce((sum, r) => sum + parseFloat(r.gross_room_amount || 0) + parseFloat(r.early_check_in_fee || 0) + parseFloat(r.late_check_out_fee || 0), 0);
    const totalOtaFee = reservations.reduce((sum, r) => sum + parseFloat(r.ota_fee_amount || 0), 0);
    const totalNetRevenue = reservations.reduce((sum, r) => sum + parseFloat(r.net_revenue_amount || 0) + parseFloat(r.early_check_in_fee || 0) + parseFloat(r.late_check_out_fee || 0), 0);

    // Total Operational Expense (BOP)
    const bopTransactions = await Transaction.findAll({
      where: {
        transaction_type: 'OPERATIONAL_EXPENSE',
      },
    });
    const totalBopExpense = bopTransactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
    const noi = parseFloat((totalNetRevenue - totalBopExpense).toFixed(2));

    // Total Guests In-House or Total active guests
    const inHouseReservations = await Reservation.findAll({
      where: { reservation_status: 'CHECKED_IN' },
      include: [{ model: Guest, as: 'guest' }],
    });
    const activeGuestsCount = inHouseReservations.length;
    const totalReservationsCount = reservations.length;

    // 4. Line Chart: 30-Day Trend (from 15 days ago to 15 days ahead)
    const trendData = [];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 15);

    // Fetch all stays in 30-day window
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 30);

    const startStr = startDate.toISOString().slice(0, 10);
    const endStr = endDate.toISOString().slice(0, 10);

    const rangeStays = await ReservationStay.findAll({
      where: {
        stay_date: { [Op.between]: [startStr, endStr] },
        stay_status: 'ACTIVE',
      },
      include: [
        {
          model: Reservation,
          as: 'reservation',
          where: { reservation_status: { [Op.ne]: 'CANCELLED' } },
          include: [{ model: BookingChannel, as: 'bookingChannel' }],
        },
        { model: Unit, as: 'unit' },
      ],
    });

    // Group stays by date
    const staysByDate = {};
    for (const stay of rangeStays) {
      const d = stay.stay_date;
      if (!staysByDate[d]) staysByDate[d] = [];
      staysByDate[d].push(stay);
    }

    for (let i = 0; i < 30; i++) {
      const cur = new Date(startDate);
      cur.setDate(cur.getDate() + i);
      const dateStr = cur.toISOString().slice(0, 10);
      const dayStays = staysByDate[dateStr] || [];

      const count = dayStays.length;
      const rate = totalCapacity > 0 ? parseFloat(((count / totalCapacity) * 100).toFixed(1)) : 0;

      let dayNetRevenue = 0;
      for (const s of dayStays) {
        const nightly = parseFloat(s.nightly_rate || 0);
        const channelFeePct = parseFloat(s.reservation?.bookingChannel?.default_fee_percentage || 0);
        const net = nightly - (nightly * channelFeePct / 100);
        dayNetRevenue += net;
      }

      // Format short label (e.g. "14 Nov")
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const label = `${cur.getDate()} ${monthNames[cur.getMonth()]}`;

      trendData.push({
        date: dateStr,
        label,
        occupancyRate: rate,
        netRevenue: Math.round(dayNetRevenue),
        roomsSold: count,
        isToday: dateStr === today,
      });
    }

    // 5. Pie Chart: Booking Channel Distribution
    const channels = await BookingChannel.findAll();
    const channelDistribution = [];

    for (const ch of channels) {
      const chReservations = await Reservation.findAll({
        where: {
          booking_channel_id: ch.id,
          reservation_status: { [Op.ne]: 'CANCELLED' },
        },
      });

      const count = chReservations.length;
      const revenue = chReservations.reduce((sum, r) => sum + parseFloat(r.net_revenue_amount || 0), 0);

      if (count > 0 || ['TRAVELOKA', 'WHATSAPP', 'BOOKING_COM', 'WALK_IN'].includes(ch.code)) {
        channelDistribution.push({
          id: ch.id,
          name: ch.name,
          code: ch.code,
          type: ch.channel_type,
          count,
          revenue: Math.round(revenue),
          feePercentage: parseFloat(ch.default_fee_percentage || 0),
        });
      }
    }

    // 6. Bar Chart: Revenue Private Room vs Dormitory
    const allActiveStays = await ReservationStay.findAll({
      where: { stay_status: 'ACTIVE' },
      include: [
        { model: Unit, as: 'unit' },
        {
          model: Reservation,
          as: 'reservation',
          where: { reservation_status: { [Op.ne]: 'CANCELLED' } },
        },
      ],
    });

    let privateRevenue = 0;
    let privateNights = 0;
    let dormRevenue = 0;
    let dormNights = 0;

    for (const stay of allActiveStays) {
      const unitCat = stay.unit?.unit_category;
      const rate = parseFloat(stay.nightly_rate || 0);
      if (unitCat === 'PRIVATE_ROOM') {
        privateRevenue += rate;
        privateNights += 1;
      } else {
        dormRevenue += rate;
        dormNights += 1;
      }
    }

    const categoryRevenue = [
      {
        category: 'Kamar Privat',
        revenue: Math.round(privateRevenue),
        nightsSold: privateNights,
        color: '#4f46e5',
      },
      {
        category: 'Dormitory',
        revenue: Math.round(dormRevenue),
        nightsSold: dormNights,
        color: '#06b6d4',
      },
    ];

    res.json({
      success: true,
      data: {
        kpis: {
          occupancyRateToday,
          occupiedToday,
          totalCapacity,
          totalNetRevenue: Math.round(totalNetRevenue),
          totalGrossRevenue: Math.round(totalGrossRevenue),
          totalBopExpense: Math.round(totalBopExpense),
          noi: Math.round(noi),
          activeGuestsCount,
          totalReservationsCount,
        },
        trendData,
        channelDistribution,
        categoryRevenue,
      },
    });
  } catch (error) {
    next(error);
  }
};
