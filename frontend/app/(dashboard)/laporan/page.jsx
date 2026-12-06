"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatRupiah } from "@/components/common/currency-format";
import ChannelBadge from "@/components/common/channel-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  BarChart3,
  Calendar,
  Lock,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Percent,
  BedDouble,
} from "lucide-react";

export default function ReportsPage() {
  const { user, isAdmin } = useAuth();

  // Tab 1: Daily Cash
  const [dailyDate, setDailyDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [dailyCash, setDailyCash] = useState(null);
  const [loadingCash, setLoadingCash] = useState(true);

  // Tab 2: Revenue (Admin only)
  const [revStartDate, setRevStartDate] = useState(
    new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0]
  );
  const [revEndDate, setRevEndDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [revenueData, setRevenueData] = useState(null);
  const [loadingRevenue, setLoadingRevenue] = useState(false);

  // Tab 3: Occupancy
  const [occStartDate, setOccStartDate] = useState(
    new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0]
  );
  const [occEndDate, setOccEndDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [occupancyData, setOccupancyData] = useState(null);
  const [loadingOccupancy, setLoadingOccupancy] = useState(false);

  // Load Daily Cash
  const fetchDailyCash = async () => {
    setLoadingCash(true);
    try {
      const res = await api.get(`/reports/daily-cash?date=${dailyDate}`);
      setDailyCash(res.data?.data || res.data);
    } catch (err) {
      console.error("Daily cash report error:", err);
    } finally {
      setLoadingCash(false);
    }
  };

  useEffect(() => {
    fetchDailyCash();
  }, [dailyDate]);

  // Load Revenue (Admin)
  const fetchRevenue = async () => {
    if (!isAdmin) return;
    setLoadingRevenue(true);
    try {
      const res = await api.get(
        `/reports/revenue?start_date=${revStartDate}&end_date=${revEndDate}`
      );
      setRevenueData(res.data?.data || res.data);
    } catch (err) {
      console.error("Revenue report error:", err);
    } finally {
      setLoadingRevenue(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchRevenue();
    }
  }, [revStartDate, revEndDate, isAdmin]);

  // Load Occupancy
  const fetchOccupancy = async () => {
    setLoadingOccupancy(true);
    try {
      const res = await api.get(
        `/reports/occupancy?start_date=${occStartDate}&end_date=${occEndDate}`
      );
      setOccupancyData(res.data?.data || res.data);
    } catch (err) {
      console.error("Occupancy report error:", err);
    } finally {
      setLoadingOccupancy(false);
    }
  };

  useEffect(() => {
    fetchOccupancy();
  }, [occStartDate, occEndDate]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Laporan & Analitik Keuangan
        </h1>
        <p className="text-sm text-slate-500">
          Ringkasan arus kas harian, komisi OTA, performa pendapatan, dan okupansi kamar.
        </p>
      </div>

      <Tabs defaultValue="daily-cash" className="w-full space-y-6">
        <TabsList className="bg-slate-100 p-1 flex flex-wrap h-auto w-full sm:w-fit gap-1">
          <TabsTrigger value="daily-cash" className="text-xs font-semibold">
            Kas Harian (Front Desk)
          </TabsTrigger>
          <TabsTrigger value="revenue" className="text-xs font-semibold flex items-center">
            <span>Pendapatan & Komisi OTA</span>
            {!isAdmin && <Lock className="w-3.5 h-3.5 ml-1.5 inline" />}
          </TabsTrigger>
          <TabsTrigger value="occupancy" className="text-xs font-semibold">
            Tingkat Okupansi Kamar
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: KAS HARIAN */}
        <TabsContent value="daily-cash" className="space-y-6">
          <Card className="border-slate-200">
            <CardContent className="p-4 flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-600">Pilih Tanggal:</span>
              <Input
                type="date"
                value={dailyDate}
                onChange={(e) => setDailyDate(e.target.value)}
                className="w-auto h-9 text-xs"
              />
            </CardContent>
          </Card>

          {loadingCash ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              Memuat laporan kas harian...
            </div>
          ) : dailyCash ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="border-slate-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-semibold text-slate-500 uppercase flex items-center justify-between">
                    <span>Total Kas Masuk</span>
                    <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-emerald-600">
                    + {formatRupiah(dailyCash.total_cash_in || 0)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Pembayaran tamu & add-ons</p>
                </CardContent>
              </Card>

              <Card className="border-slate-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-semibold text-slate-500 uppercase flex items-center justify-between">
                    <span>Total Kas Keluar</span>
                    <ArrowUpRight className="w-4 h-4 text-rose-600" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-rose-600">
                    - {formatRupiah(dailyCash.total_cash_out || 0)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Pengeluaran & refund kasir</p>
                </CardContent>
              </Card>

              <Card className="border-slate-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-semibold text-slate-500 uppercase flex items-center justify-between">
                    <span>Saldo Bersih Kas</span>
                    <BarChart3 className="w-4 h-4 text-indigo-600" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-slate-900">
                    {formatRupiah(dailyCash.net_cash_balance || 0)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Total kas di laci kasir</p>
                </CardContent>
              </Card>
            </div>
          ) : null}
        </TabsContent>

        {/* TAB 2: PENDAPATAN & KOMISI OTA (ADMIN ONLY) */}
        <TabsContent value="revenue" className="space-y-6">
          {!isAdmin ? (
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="p-8 text-center text-amber-800 space-y-2">
                <Lock className="w-10 h-10 mx-auto text-amber-600" />
                <h3 className="font-bold text-base">Akses Khusus Administrator / Owner</h3>
                <p className="text-xs max-w-md mx-auto">
                  Sesuai kebijakan RBAC, Staff Front Desk tidak memiliki wewenang untuk melihat
                  laporan pendapatan kotor, potongan komisi OTA, dan laba bersih.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Date Filter */}
              <Card className="border-slate-200">
                <CardContent className="p-4 flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">Dari:</span>
                    <Input
                      type="date"
                      value={revStartDate}
                      onChange={(e) => setRevStartDate(e.target.value)}
                      className="w-auto h-9 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">Sampai:</span>
                    <Input
                      type="date"
                      value={revEndDate}
                      onChange={(e) => setRevEndDate(e.target.value)}
                      className="w-auto h-9 text-xs"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Summary Totals */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="border-slate-200">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
                      Pendapatan Kotor (Gross)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-slate-900">
                      {formatRupiah(revenueData?.total_gross || 0)}
                    </p>
                  </CardContent>
                </Card>

                <Card className="border-slate-200">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
                      Potongan Komisi OTA
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-rose-600">
                      - {formatRupiah(revenueData?.total_ota_fee || 0)}
                    </p>
                  </CardContent>
                </Card>

                <Card className="border-slate-200">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
                      Pendapatan Bersih (Net Revenue)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-emerald-600">
                      {formatRupiah(revenueData?.total_net || 0)}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Channel Breakdown */}
              <Card className="border-slate-200 overflow-hidden">
                <CardHeader className="pb-3 border-b border-slate-100">
                  <CardTitle className="text-sm font-bold text-slate-800">
                    Rincian Pendapatan per Channel Pemesanan
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="px-5 py-3">Channel</th>
                          <th className="px-5 py-3">Tipe</th>
                          <th className="px-5 py-3 text-right">Gross Amount</th>
                          <th className="px-5 py-3 text-right">Komisi OTA</th>
                          <th className="px-5 py-3 text-right">Net Revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(revenueData?.by_channel || []).map((ch, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="px-5 py-3 font-semibold text-slate-900">
                              <ChannelBadge code={ch.channel_code} name={ch.channel_name} />
                            </td>
                            <td className="px-5 py-3 text-slate-600">{ch.channel_type}</td>
                            <td className="px-5 py-3 text-right font-medium text-slate-800">
                              {formatRupiah(ch.gross_amount)}
                            </td>
                            <td className="px-5 py-3 text-right text-rose-600 font-medium">
                              - {formatRupiah(ch.ota_fee)}
                            </td>
                            <td className="px-5 py-3 text-right font-bold text-emerald-700">
                              {formatRupiah(ch.net_amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* TAB 3: TINGKAT OKUPANSI */}
        <TabsContent value="occupancy" className="space-y-6">
          <Card className="border-slate-200">
            <CardContent className="p-4 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Dari:</span>
                <Input
                  type="date"
                  value={occStartDate}
                  onChange={(e) => setOccStartDate(e.target.value)}
                  className="w-auto h-9 text-xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Sampai:</span>
                <Input
                  type="date"
                  value={occEndDate}
                  onChange={(e) => setOccEndDate(e.target.value)}
                  className="w-auto h-9 text-xs"
                />
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
                  Rata-Rata Okupansi Keseluruhan
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-indigo-600">
                  {occupancyData?.overall_occupancy_rate || 0}%
                </p>
                <p className="text-xs text-slate-500 mt-1">Dari total 14 unit aktif</p>
              </CardContent>
            </Card>

            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
                  Total Kamar / Bed Terisi
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-slate-900">
                  {occupancyData?.occupied_stays_count || 0}
                </p>
                <p className="text-xs text-slate-500 mt-1">Room nights terjual</p>
              </CardContent>
            </Card>

            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
                  Kapasitas Total
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-slate-900">
                  {occupancyData?.total_capacity_available || 0}
                </p>
                <p className="text-xs text-slate-500 mt-1">Room nights tersedia</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
