"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { formatRupiah } from "@/components/common/currency-format";
import StatusBadge from "@/components/common/status-badge";
import ChannelBadge from "@/components/common/channel-badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Plus, CalendarCheck2 } from "lucide-react";

export default function ReservationsPage() {
  const [reservations, setReservations] = useState([]);
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [channelFilter, setChannelFilter] = useState("ALL");

  useEffect(() => {
    async function loadData() {
      try {
        const [resReservations, resChannels] = await Promise.all([
          api.get("/reservations"),
          api.get("/booking-channels"),
        ]);
        const resData = resReservations.data?.data || resReservations.data || [];
        setReservations(Array.isArray(resData) ? resData : []);
        const chData = resChannels.data?.data || resChannels.data || [];
        setChannels(Array.isArray(chData) ? chData : []);
      } catch (err) {
        console.error("Failed to load reservations:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const filteredReservations = reservations.filter((r) => {
    // Search
    const matchesSearch =
      r.booking_code?.toLowerCase().includes(search.toLowerCase()) ||
      r.guest?.full_name?.toLowerCase().includes(search.toLowerCase());

    // Status filter
    const matchesStatus =
      statusFilter === "ALL" || r.reservation_status === statusFilter;

    // Channel filter
    const matchesChannel =
      channelFilter === "ALL" ||
      r.booking_channel_id?.toString() === channelFilter;

    return matchesSearch && matchesStatus && matchesChannel;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Daftar Reservasi
          </h1>
          <p className="text-sm text-slate-500">
            Kelola seluruh pemesanan kamar dan dormitory Backpacker Kawah Ijen.
          </p>
        </div>
        <Button asChild className="bg-indigo-600 hover:bg-indigo-700 gap-2">
          <Link href="/reservasi/new">
            <Plus className="w-4 h-4" />
            <span>Buat Reservasi</span>
          </Link>
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <Input
              id="reservation-search"
              name="search"
              aria-label="Cari kode booking atau nama tamu"
              placeholder="Cari kode booking atau nama tamu..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              id="reservation-status-filter"
              name="status"
              aria-label="Filter status reservasi"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Semua Status</option>
              <option value="RESERVED">Reserved</option>
              <option value="CHECKED_IN">Checked In</option>
              <option value="CHECKED_OUT">Checked Out</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="HOUSE_USE">House Use</option>
            </select>

            <select
              id="reservation-channel-filter"
              name="channel"
              aria-label="Filter channel pemesanan"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Semua Channel</option>
              {channels.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Reservation Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              Memuat data reservasi...
            </div>
          ) : filteredReservations.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <CalendarCheck2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-700">Tidak ada reservasi ditemukan</p>
              <p className="text-xs text-slate-600 mt-1">
                Ubah kata kunci pencarian atau buat reservasi baru.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Kode Booking</th>
                    <th className="px-5 py-3 font-semibold">Nama Tamu</th>
                    <th className="px-5 py-3 font-semibold">Channel</th>
                    <th className="px-5 py-3 font-semibold">Kamar / Unit</th>
                    <th className="px-5 py-3 font-semibold">Total Tagihan</th>
                    <th className="px-5 py-3 font-semibold">Status Inap</th>
                    <th className="px-5 py-3 font-semibold">Pembayaran</th>
                    <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReservations.map((res) => {
                    const uniqueUnits = [
                      ...new Set(res.stays?.map((s) => s.unit?.unit_name).filter(Boolean)),
                    ].join(", ");

                    return (
                      <tr key={res.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-4 font-mono font-bold text-xs text-indigo-600">
                          {res.booking_code}
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-900">
                            {res.guest?.full_name || "-"}
                          </div>
                          <div className="text-xs text-slate-600">
                            {res.guest?.phone_whatsapp || ""}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <ChannelBadge
                            code={res.bookingChannel?.code}
                            name={res.bookingChannel?.name}
                          />
                        </td>
                        <td className="px-5 py-4 text-xs font-medium text-slate-700">
                          {uniqueUnits || "-"}
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {formatRupiah(res.gross_room_amount)}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={res.reservation_status} />
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={res.payment_status} type="payment" />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                            <Link href={`/reservasi/${res.id}`}>
                              Kelola
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
