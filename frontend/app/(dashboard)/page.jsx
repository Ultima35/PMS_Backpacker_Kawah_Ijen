"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { formatRupiah } from "@/components/common/currency-format";
import StatusBadge from "@/components/common/status-badge";
import ChannelBadge from "@/components/common/channel-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  ResponsiveContainer
} from "recharts";
import {
  CalendarDays,
  Users,
  DollarSign,
  Plus,
  ArrowRight,
  TrendingUp,
  Receipt,
  PieChart as PieIcon,
  Wallet,
  AlertCircle,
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
  const [expenseError, setExpenseError] = useState("");
  const closeTimerRef = useRef(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleExpenseModalOpenChange = (open) => {
    clearCloseTimer();
    setExpenseSuccess("");
    setExpenseError("");
    setShowExpenseModal(open);
  };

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
    return () => {
      clearCloseTimer();
    };
  }, []);

  // Handle Quick BOP Submit
  const handleQuickExpenseSubmit = async (e) => {
    e.preventDefault();
    setExpenseError("");
    setExpenseSuccess("");
    if (!expenseForm.amount || parseFloat(expenseForm.amount) <= 0) {
      setExpenseError("Nominal pengeluaran harus lebih dari 0.");
      return;
    }

    try {
      setExpenseSaving(true);
      const res = await api.post("/transactions/expense", {
        amount: parseFloat(expenseForm.amount),
        payment_method: expenseForm.payment_method,
        notes: expenseForm.notes || "Biaya Operasional Front Desk",
      });
      if (res.data?.success) {
        setExpenseSuccess("Pengeluaran operasional berhasil dicatat.");
        setExpenseForm({ amount: "", payment_method: "CASH", notes: "" });
        // Refresh analytics
        fetchDashboardData();
        clearCloseTimer();
        closeTimerRef.current = setTimeout(() => {
          closeTimerRef.current = null;
          setExpenseSuccess("");
          setShowExpenseModal(false);
        }, 1500);
      }
    } catch (err) {
      console.error("Quick expense error:", err);
      setExpenseError(err.response?.data?.message || "Gagal mencatat pengeluaran.");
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
    <div className="space-y-6 pb-10">
      {/* Top Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Ringkasan Operasional
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Ketersediaan 14 unit harian, kasir operasional, dan analitik pendapatan Private Room serta Dormitory.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <Button
            type="button"
            onClick={() => setShowExpenseModal(true)}
            variant="outline"
            className="gap-2 text-xs font-medium h-9 px-3.5"
          >
            <Receipt className="w-4 h-4 text-slate-600" />
            <span>Catat BOP</span>
          </Button>

          <Button asChild variant="outline" className="gap-2 text-xs font-medium h-9 px-3.5">
            <Link href="/tape-chart">
              <CalendarDays className="w-4 h-4 text-slate-600" />
              <span>Tape Chart</span>
            </Link>
          </Button>

          <Button asChild className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2 text-xs font-medium h-9 px-4">
            <Link href="/reservasi/new">
              <Plus className="w-4 h-4" />
              <span>Reservasi Baru</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* 4 TOP KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200 shadow-sm rounded-2xl bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle as="h2" className="text-xs font-semibold text-slate-600">
              Okupansi Hari Ini
            </CardTitle>
            <TrendingUp className="w-4 h-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                {kpis.occupancyRateToday}%
              </span>
              <span className="text-xs font-medium text-slate-600 tabular-nums">
                ({kpis.occupiedToday}/{kpis.totalCapacity} unit)
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-3 flex items-center justify-between">
              <span>Kapasitas tersedia</span>
              <span className="font-medium text-slate-700 tabular-nums">{kpis.totalCapacity - kpis.occupiedToday} slot kosong</span>
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm rounded-2xl bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle as="h2" className="text-xs font-semibold text-slate-600">
              Total Net Revenue
            </CardTitle>
            <Wallet className="w-4 h-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl sm:text-3xl font-semibold text-slate-900 truncate tabular-nums">
              {formatRupiah(kpis.totalNetRevenue)}
            </div>
            <p className="text-xs text-slate-600 mt-3 tabular-nums">
              Gross: {formatRupiah(kpis.totalGrossRevenue)}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Setelah potongan komisi OTA
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm rounded-2xl bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle as="h2" className="text-xs font-semibold text-slate-600">
              Laba Bersih (NOI)
            </CardTitle>
            <DollarSign className="w-4 h-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl sm:text-3xl font-semibold text-slate-900 truncate tabular-nums">
              {formatRupiah(kpis.noi)}
            </div>
            <p className="text-xs text-slate-600 mt-3 flex items-center justify-between">
              <span>Beban BOP:</span>
              <span className="font-medium text-rose-700 tabular-nums">-{formatRupiah(kpis.totalBopExpense)}</span>
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Net Revenue dikurangi Total Beban BOP
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm rounded-2xl bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle as="h2" className="text-xs font-semibold text-slate-600">
              Tamu In-House
            </CardTitle>
            <Users className="w-4 h-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                {kpis.activeGuestsCount}
              </span>
              <span className="text-xs font-medium text-slate-600">Tamu terdaftar</span>
            </div>
            <p className="text-xs text-slate-600 mt-3 flex items-center justify-between">
              <span>Status Check-In aktif</span>
              <Link href="/tamu" className="text-indigo-700 font-medium hover:underline">
                Lihat Tamu &rarr;
              </Link>
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Kamar dan bed yang sedang dihuni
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
              <CardTitle as="h2" className="text-base font-semibold text-slate-900 flex items-center gap-2">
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
              <span className="flex items-center gap-1.5 text-emerald-700">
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
            <CardTitle as="h2" className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-indigo-600" />
              <span>Distribusi Channel</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Pangsa reservasi OTA vs Saluran Langsung (Direct).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2 flex-1 flex flex-col justify-center">
            {channelData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-xs text-slate-600">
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
            <CardTitle as="h2" className="text-base font-semibold text-slate-900 flex items-center gap-2">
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
              <CardTitle as="h2" className="text-base font-semibold text-slate-900">
                Reservasi Terkini
              </CardTitle>
              <CardDescription className="text-xs">
                Aktivitas reservasi terbaru yang masuk ke sistem.
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="gap-1 text-indigo-600 text-xs font-semibold hover:bg-indigo-50">
              <Link href="/reservasi">
                <span>Lihat Semua</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                Memuat data reservasi...
              </div>
            ) : recentReservations.length === 0 ? (
              <div className="p-8 text-center text-slate-600 text-xs">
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
                              <p className="text-[11px] font-mono text-slate-600">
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
                        <td className="px-5 py-3.5 font-semibold text-slate-800 text-xs sm:text-sm tabular-nums">
                          {formatRupiah(res.gross_room_amount)}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={res.reservation_status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Button asChild variant="outline" size="sm" className="h-8 text-xs font-medium rounded-lg">
                            <Link href={`/reservasi/${res.id}`}>
                              Detail
                            </Link>
                          </Button>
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
      <Dialog open={showExpenseModal} onOpenChange={handleExpenseModalOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-indigo-600" />
              <span>Catat Beban Operasional (BOP)</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Pengeluaran kasir dan operasional homestay.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleQuickExpenseSubmit} className="space-y-4 py-1">
            {expenseSuccess && (
              <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg flex items-center gap-2 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                <span>{expenseSuccess}</span>
              </div>
            )}

            {expenseError && (
              <div className="p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-lg flex items-center gap-2 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 text-rose-700 flex-shrink-0" />
                <span>{expenseError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="bop-amount">Nominal Pengeluaran (Rp) *</Label>
              <Input
                id="bop-amount"
                name="amount"
                type="number"
                min="1"
                required
                placeholder="Contoh: 50000"
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bop-method">Metode Pembayaran Kasir *</Label>
              <select
                id="bop-method"
                name="payment_method"
                value={expenseForm.payment_method}
                onChange={(e) => setExpenseForm({ ...expenseForm, payment_method: e.target.value })}
                className="w-full h-10 px-3 py-2 border border-input rounded-md text-sm bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="CASH">Tunai (Kas Fisik Kasir)</option>
                <option value="TRANSFER_BCA">Transfer Bank BCA</option>
                <option value="QRIS">QRIS</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bop-notes">Keperluan / Catatan BOP *</Label>
              <textarea
                id="bop-notes"
                name="notes"
                required
                rows={2}
                placeholder="Contoh: Beli sabun cuci, isi ulang air galon, gas dapur"
                value={expenseForm.notes}
                onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-input rounded-md text-sm bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleExpenseModalOpenChange(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={expenseSaving}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                {expenseSaving ? "Menyimpan..." : "Simpan Pengeluaran"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
