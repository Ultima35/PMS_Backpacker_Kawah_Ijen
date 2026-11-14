"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { formatRupiah } from "@/components/common/currency-format";
import StatusBadge from "@/components/common/status-badge";
import ChannelBadge from "@/components/common/channel-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  CalendarDays,
  CalendarCheck2,
  Users,
  CheckCircle2,
  DollarSign,
  Plus,
  ArrowRight,
  TrendingUp,
  BedDouble
} from "lucide-react";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    activeReservations: 0,
    checkedInToday: 0,
    occupancyRate: 0,
    todayRevenue: 0,
  });
  const [recentReservations, setRecentReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const today = new Date().toISOString().split("T")[0];

        // Fetch reservations
        const resReservations = await api.get("/reservations");
        const allRes = Array.isArray(resReservations.data?.data)
          ? resReservations.data.data
          : (Array.isArray(resReservations.data) ? resReservations.data : []);

        const active = allRes.filter((r) =>
          ["RESERVED", "CHECKED_IN"].includes(r.reservation_status)
        ).length;

        const checkedIn = allRes.filter(
          (r) => r.reservation_status === "CHECKED_IN"
        ).length;

        // Fetch daily cash
        let todayCash = 0;
        try {
          const resCash = await api.get(`/reports/daily-cash?date=${today}`);
          todayCash = resCash.data?.data?.total_cash_in || resCash.data?.total_cash_in || 0;
        } catch (e) {
          console.warn("Could not fetch daily cash:", e);
        }

        // Fetch occupancy
        let occ = 0;
        try {
          const resOcc = await api.get(
            `/reports/occupancy?start_date=${today}&end_date=${today}`
          );
          occ = resOcc.data?.data?.overall_occupancy_rate || resOcc.data?.overall_occupancy_rate || 0;
        } catch (e) {
          console.warn("Could not fetch occupancy:", e);
        }

        setStats({
          activeReservations: active,
          checkedInToday: checkedIn,
          occupancyRate: occ,
          todayRevenue: todayCash,
        });

        // 5 latest reservations
        setRecentReservations(allRes.slice(0, 5));
      } catch (err) {
        console.error("Dashboard error:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Ringkasan Operasional
          </h1>
          <p className="text-sm text-slate-500">
            Status ketersediaan dan aktivitas terkini di Backpacker Kawah Ijen.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/tape-chart">
            <Button variant="outline" className="gap-2">
              <CalendarDays className="w-4 h-4" />
              <span>Tape Chart</span>
            </Button>
          </Link>
          <Link href="/reservasi/new">
            <Button className="bg-indigo-600 hover:bg-indigo-700 gap-2">
              <Plus className="w-4 h-4" />
              <span>Reservasi Baru</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
              Reservasi Aktif
            </CardTitle>
            <CalendarCheck2 className="w-4 h-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {stats.activeReservations}
            </div>
            <p className="text-xs text-slate-500 mt-1">Status Reserved & Checked In</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
              Tamu Menginap
            </CardTitle>
            <BedDouble className="w-4 h-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {stats.checkedInToday}
            </div>
            <p className="text-xs text-slate-500 mt-1">Kamar / Bed Terisi Saat Ini</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
              Tingkat Okupansi
            </CardTitle>
            <TrendingUp className="w-4 h-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {stats.occupancyRate}%
            </div>
            <p className="text-xs text-slate-500 mt-1">Dari total 14 unit aktif</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
              Kas Masuk Hari Ini
            </CardTitle>
            <DollarSign className="w-4 h-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {formatRupiah(stats.todayRevenue)}
            </div>
            <p className="text-xs text-slate-500 mt-1">Total penerimaan kasir</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Reservations Table */}
      <Card className="border-slate-200">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">
              Reservasi Terkini
            </CardTitle>
            <p className="text-xs text-slate-500">
              5 reservasi terbaru yang masuk ke sistem
            </p>
          </div>
          <Link href="/reservasi">
            <Button variant="ghost" size="sm" className="gap-1 text-indigo-600">
              <span>Lihat Semua</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              Memuat data reservasi...
            </div>
          ) : recentReservations.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              Belum ada data reservasi. Silakan buat reservasi baru.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-y border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Kode Booking</th>
                    <th className="px-6 py-3">Nama Tamu</th>
                    <th className="px-6 py-3">Channel</th>
                    <th className="px-6 py-3">Total Biaya</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentReservations.map((res) => (
                    <tr key={res.id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4 font-mono font-medium text-indigo-600">
                        {res.booking_code}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {res.guest?.full_name || "-"}
                      </td>
                      <td className="px-6 py-4">
                        <ChannelBadge
                          code={res.bookingChannel?.code}
                          name={res.bookingChannel?.name}
                        />
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-700">
                        {formatRupiah(res.gross_room_amount)}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={res.reservation_status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link href={`/reservasi/${res.id}`}>
                          <Button variant="outline" size="sm">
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
  );
}
