"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { formatRupiah } from "@/components/common/currency-format";
import StatusBadge from "@/components/common/status-badge";
import ChannelBadge from "@/components/common/channel-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";
import {
  CalendarDays,
  CalendarCheck2,
  Users,
  DollarSign,
  Plus,
  ArrowRight,
  TrendingUp,
  BedDouble,
  Receipt,
  PieChart as PieIcon,
  Sparkles,
  ArrowUpRight,
  Wallet,
  AlertCircle,
  X,
  CheckCircle2,
  Building2
} from "lucide-react";

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [recentReservations, setRecentReservations] = useState([]);

  // Modal quick BOP expense
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    amount: "",
    payment_method: "CASH",
    notes: "",
  });
  const [expenseSaving, setExpenseSaving] = useState(false);
  const [expenseSuccess, setExpenseSuccess] = useState("");

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // 1. Fetch analytics aggregation
      const resAnalytics = await api.get("/v1/analytics/dashboard");
      if (resAnalytics.data?.success) {
        setAnalytics(resAnalytics.data.data);
      }

      // 2. Fetch latest reservations
      const resReservations = await api.get("/reservations");
      const allRes = Array.isArray(resReservations.data?.data)
        ? resReservations.data.data
        : (Array.isArray(resReservations.data) ? resReservations.data : []);

      setRecentReservations(allRes.slice(0, 5));
    } catch (err) {
      console.error("Dashboard error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Handle Quick BOP Submit
  const handleQuickExpenseSubmit = async (e) => {
    e.preventDefault();
    if (!expenseForm.amount || parseFloat(expenseForm.amount) <= 0) return;

    try {
      setExpenseSaving(true);
      const res = await api.post("/transactions/expense", {
        amount: parseFloat(expenseForm.amount),
        payment_method: expenseForm.payment_method,
        notes: expenseForm.notes || "Biaya Operasional Front Desk",
      });
      if (res.data?.success) {
        setExpenseSuccess("Pengeluaran operasional berhasil dicatat!");
        setExpenseForm({ amount: "", payment_method: "CASH", notes: "" });
        // Refresh analytics
        fetchDashboardData();
        setTimeout(() => {
          setExpenseSuccess("");
          setShowExpenseModal(false);
        }, 1500);
      }
    } catch (err) {
      console.error("Quick expense error:", err);
      alert("Gagal mencatat pengeluaran: " + (err.response?.data?.message || err.message));
    } finally {
      setExpenseSaving(false);
    }
  };

  const kpis = analytics?.kpis || {
    occupancyRateToday: 0,
    occupiedToday: 0,
    totalCapacity: 14,
    totalNetRevenue: 0,
    totalGrossRevenue: 0,
    totalBopExpense: 0,
    noi: 0,
    activeGuestsCount: 0,
  };

  const trendData = analytics?.trendData || [];
  const channelData = analytics?.channelDistribution || [];
  const categoryRevenue = analytics?.categoryRevenue || [];

  // Colors for channel pie
  const CHANNEL_COLORS = {
    TRAVELOKA: "#0264d6",
    BOOKING_COM: "#003580",
    TIKET_COM: "#00a2e5",
    WHATSAPP: "#10b981",
    WALK_IN: "#6366f1",
    HOUSE_USE: "#94a3b8",
  };

  const getChannelColor = (code, index) => {
    return CHANNEL_COLORS[code] || ["#6366f1", "#10b981", "#f59e0b", "#06b6d4", "#8b5cf6"][index % 5];
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Top Header with Greeting & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-7 rounded-3xl shadow-sm relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold mb-2 backdrop-blur-sm border border-indigo-500/30">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>PMS Antigravity Edition &bull; 14 Slot Harian</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Backpacker Kawah Ijen
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-xl">
            Sistem terpusat ketersediaan kamar, kasir operasional, dan analitik pendapatan hibrida (*Private Room & Dormitory*).
          </p>
        </div>

        {/* Quick action buttons */}
        <div className="flex items-center flex-wrap gap-2.5 relative z-10">
          <Button
            onClick={() => setShowExpenseModal(true)}
            variant="outline"
            className="bg-slate-800/80 hover:bg-slate-700/80 text-white border-slate-700 gap-2 text-xs font-medium rounded-xl h-10 px-4"
          >
            <Receipt className="w-4 h-4 text-amber-400" />
            <span>Catat BOP</span>
          </Button>

          <Link href="/tape-chart">
            <Button
              variant="outline"
              className="bg-slate-800/80 hover:bg-slate-700/80 text-white border-slate-700 gap-2 text-xs font-medium rounded-xl h-10 px-4"
            >
              <CalendarDays className="w-4 h-4 text-emerald-400" />
              <span>Tape Chart</span>
            </Button>
          </Link>

          <Link href="/reservasi/new">
            <Button className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2 text-xs font-semibold rounded-xl h-10 px-4 shadow-sm shadow-indigo-500/30">
              <Plus className="w-4 h-4" />
              <span>+ Reservasi Baru</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* 4 TOP KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Okupansi Hari Ini */}
        <Card className="border-slate-200 shadow-sm rounded-2xl hover:shadow-md transition-shadow relative overflow-hidden bg-white">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-indigo-600" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Okupansi Hari Ini
            </CardTitle>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">
                {kpis.occupancyRateToday}%
              </span>
              <span className="text-xs font-semibold text-slate-500">
                ({kpis.occupiedToday}/{kpis.totalCapacity} unit)
              </span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
              <div
                className="bg-indigo-600 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(kpis.occupancyRateToday, 100)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
              <span>Kapasitas Tersedia</span>
              <span className="font-semibold text-slate-700">{kpis.totalCapacity - kpis.occupiedToday} slot kosong</span>
            </p>
          </CardContent>
        </Card>

        {/* KPI 2: Total Net Revenue */}
        <Card className="border-slate-200 shadow-sm rounded-2xl hover:shadow-md transition-shadow relative overflow-hidden bg-white">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Net Revenue
            </CardTitle>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 truncate">
              {formatRupiah(kpis.totalNetRevenue)}
            </div>
            <p className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
              <span>Gross: {formatRupiah(kpis.totalGrossRevenue)}</span>
              <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded text-[10px]">
                Net OTA
              </span>
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Sudah dipotong komisi saluran OTA
            </p>
          </CardContent>
        </Card>

        {/* KPI 3: Laba Bersih (NOI) */}
        <Card className="border-slate-200 shadow-sm rounded-2xl hover:shadow-md transition-shadow relative overflow-hidden bg-white">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Laba Bersih (NOI)
            </CardTitle>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <DollarSign className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 truncate">
              {formatRupiah(kpis.noi)}
            </div>
            <p className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
              <span>Beban BOP:</span>
              <span className="font-semibold text-red-600">-{formatRupiah(kpis.totalBopExpense)}</span>
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Net Revenue dikurangi Total Beban BOP
            </p>
          </CardContent>
        </Card>

        {/* KPI 4: Tamu In-House */}
        <Card className="border-slate-200 shadow-sm rounded-2xl hover:shadow-md transition-shadow relative overflow-hidden bg-white">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Tamu In-House
            </CardTitle>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Users className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">
                {kpis.activeGuestsCount}
              </span>
              <span className="text-xs font-medium text-slate-500">Tamu Terdaftar</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
              <span>Status Check-In Aktif</span>
              <Link href="/tamu" className="text-indigo-600 font-semibold hover:underline">
                Lihat Tamu &rarr;
              </Link>
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Kamar dan Bed yang sedang dihuni
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ANALYTICS CHARTS (RECHARTS) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CHART 1: 30-Day Trend (Width 2/3) */}
        <Card className="lg:col-span-2 border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <span>Tren Okupansi & Pendapatan Bersih (30 Hari)</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Pergerakan tingkat keterisian unit (%) dan pendapatan harian (Net IDR).
              </CardDescription>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-indigo-600">
                <span className="w-3 h-3 rounded-full bg-indigo-600 inline-block" />
                Okupansi (%)
              </span>
              <span className="flex items-center gap-1.5 text-emerald-600">
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                Net Revenue (IDR)
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorOcc" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: '#e2e8f0' }}
                  />
                  <YAxis
                    yAxisId="left"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, 100]}
                    unit="%"
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-700 text-xs space-y-1">
                            <p className="font-bold text-slate-200 border-b border-slate-800 pb-1">
                              {d.label} {d.isToday && "(Hari Ini)"}
                            </p>
                            <p className="text-indigo-300 font-semibold">
                              Okupansi: {d.occupancyRate}% ({d.roomsSold} unit terisi)
                            </p>
                            <p className="text-emerald-400 font-semibold">
                              Net Revenue: {formatRupiah(d.netRevenue)}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="occupancyRate"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorOcc)"
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="netRevenue"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorRev)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* CHART 2: Channel Distribution Pie (Width 1/3) */}
        <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white flex flex-col justify-between">
          <CardHeader className="pb-2 border-b border-slate-100">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-indigo-600" />
              <span>Distribusi Channel</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Pangsa reservasi OTA vs Saluran Langsung (Direct).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2 flex-1 flex flex-col justify-center">
            {channelData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-xs text-slate-400">
                Belum ada data reservasi
              </div>
            ) : (
              <>
                <div className="h-[180px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={channelData}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={3}
                      >
                        {channelData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={getChannelColor(entry.code, index)} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            return (
                              <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-xl border border-slate-700">
                                <p className="font-bold text-slate-200">{d.name}</p>
                                <p className="text-indigo-300">{d.count} Reservasi</p>
                                <p className="text-emerald-400">{formatRupiah(d.revenue)}</p>
                                <p className="text-[10px] text-slate-400">Komisi OTA: {d.feePercentage}%</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Custom Compact Legend */}
                <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-100">
                  {channelData.slice(0, 4).map((ch, idx) => (
                    <div key={ch.id} className="flex items-center gap-2 text-xs">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: getChannelColor(ch.code, idx) }}
                      />
                      <span className="truncate text-slate-600 font-medium">{ch.name}</span>
                      <span className="ml-auto font-bold text-slate-900">{ch.count}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* CHART 3: Private vs Dorm Comparison + Quick Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Private vs Dormitory Bar Chart */}
        <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
          <CardHeader className="pb-2 border-b border-slate-100">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <span>Pendapatan: Privat vs Asrama</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Perbandingan pendapatan kotor Private Room vs Dormitory Bed.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryRevenue} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-xl border border-slate-700">
                            <p className="font-bold text-slate-200">{d.category}</p>
                            <p className="text-indigo-300 font-semibold">
                              Revenue: {formatRupiah(d.revenue)}
                            </p>
                            <p className="text-slate-400 text-[11px]">
                              Total: {d.nightsSold} malam terjual
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="revenue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* RECENT RESERVATIONS (2 columns) */}
        <Card className="lg:col-span-2 border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">
                Reservasi Terkini
              </CardTitle>
              <CardDescription className="text-xs">
                Aktivitas reservasi terbaru yang masuk ke sistem.
              </CardDescription>
            </div>
            <Link href="/reservasi">
              <Button variant="ghost" size="sm" className="gap-1 text-indigo-600 text-xs font-semibold hover:bg-indigo-50">
                <span>Lihat Semua</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                Memuat data reservasi...
              </div>
            ) : recentReservations.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                Belum ada data reservasi. Silakan buat reservasi baru.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 font-semibold border-b border-slate-100">
                    <tr>
                      <th className="px-5 py-3">Kode / Tamu</th>
                      <th className="px-5 py-3">Channel</th>
                      <th className="px-5 py-3">Total Biaya</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentReservations.map((res) => (
                      <tr key={res.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 font-bold text-xs flex items-center justify-center flex-shrink-0">
                              {res.guest?.full_name?.[0]?.toUpperCase() || "G"}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900 text-xs sm:text-sm">
                                {res.guest?.full_name || "-"}
                              </p>
                              <p className="text-[11px] font-mono text-slate-400">
                                {res.booking_code}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <ChannelBadge
                            code={res.bookingChannel?.code}
                            name={res.bookingChannel?.name}
                          />
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-800 text-xs sm:text-sm">
                          {formatRupiah(res.gross_room_amount)}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={res.reservation_status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link href={`/reservasi/${res.id}`}>
                            <Button variant="outline" size="sm" className="h-8 text-xs font-medium rounded-lg">
                              Detail
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* QUICK EXPENSE MODAL (BOP) */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-600 rounded-xl">
                  <Receipt className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Catat Beban Operasional (BOP)</h3>
                  <p className="text-xs text-slate-300">Pengeluaran kasir & homestay</p>
                </div>
              </div>
              <button
                onClick={() => setShowExpenseModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickExpenseSubmit} className="p-6 space-y-4">
              {expenseSuccess && (
                <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{expenseSuccess}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nominal Pengeluaran (Rp)*
                </label>
                <input
                  type="number"
                  required
                  placeholder="Contoh: 50000"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Metode Pembayaran Kasir*
                </label>
                <select
                  value={expenseForm.payment_method}
                  onChange={(e) => setExpenseForm({ ...expenseForm, payment_method: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                >
                  <option value="CASH">Tunai (Kas Fisik Kasir)</option>
                  <option value="TRANSFER_BCA">Transfer Bank BCA</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Keperluan / Catatan BOP*
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="Misal: Beli sabun cuci, isi ulang air galon, gas dapur"
                  value={expenseForm.notes}
                  onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowExpenseModal(false)}
                  className="rounded-xl text-xs"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={expenseSaving}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold px-5"
                >
                  {expenseSaving ? "Menyimpan..." : "Simpan Pengeluaran"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
