"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { formatRupiah } from "@/components/common/currency-format";
import StatusBadge from "@/components/common/status-badge";
import ChannelBadge from "@/components/common/channel-badge";
import RoomMoveSheet from "@/components/reservation/room-move-sheet";
import PenaltySheet from "@/components/reservation/penalty-sheet";
import ExtendStaySheet from "@/components/reservation/extend-stay-sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  CalendarCheck2,
  User,
  BedDouble,
  DollarSign,
  ArrowLeft,
  CheckCircle2,
  LogOut,
  Clock,
  ArrowRightLeft,
  XCircle,
  Plus,
  CalendarPlus,
  AlertCircle,
  CreditCard,
} from "lucide-react";

export default function ReservationDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [reservation, setReservation] = useState(null);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  // Sheet / Modal triggers
  const [isRoomMoveOpen, setIsRoomMoveOpen] = useState(false);
  const [isPenaltyOpen, setIsPenaltyOpen] = useState(false);
  const [isExtendOpen, setIsExtendOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isRefundOpen, setIsRefundOpen] = useState(false);

  // Form states for Payment & Refund
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);

  const fetchReservation = async () => {
    try {
      const res = await api.get(`/reservations/${id}`);
      setReservation(res.data?.data || res.data);
    } catch (err) {
      setError("Gagal memuat detail reservasi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservation();
    // Load units for room move
    api.get("/units").then((res) => {
      const all = res.data?.data || res.data || [];
      const bookable = [];
      all.forEach((u) => {
        if (u.unit_category === "PRIVATE_ROOM" || u.unit_category === "DORM_BED") {
          bookable.push(u);
        }
        if (u.beds && Array.isArray(u.beds)) {
          u.beds.forEach((b) => bookable.push(b));
        }
      });
      setUnits(bookable);
    });
  }, [id]);

  const handleCheckIn = async () => {
    try {
      await api.patch(`/reservations/${id}/check-in`);
      setActionSuccess("Tamu berhasil di-Check-In!");
      fetchReservation();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal check-in.");
    }
  };

  const handleCheckOut = async () => {
    try {
      await api.patch(`/reservations/${id}/check-out`);
      setActionSuccess("Tamu berhasil di-Check-Out!");
      fetchReservation();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal check-out.");
    }
  };

  const handleCancel = async () => {
    if (!confirm("Yakin ingin membatalkan reservasi ini? Kamar akan dikembalikan ke status tersedia.")) return;
    try {
      await api.patch(`/reservations/${id}/cancel`);
      setActionSuccess("Reservasi berhasil dibatalkan.");
      fetchReservation();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal membatalkan reservasi.");
    }
  };

  const handleAddPayment = async (e) => {
    e.preventDefault();
    setPaymentLoading(true);
    try {
      await api.post("/transactions", {
        reservation_id: parseInt(id, 10),
        transaction_type: "PAYMENT",
        amount: parseFloat(paymentAmount),
        cash_flow_direction: "CASH_IN",
        payment_method: paymentMethod,
        notes: paymentNotes || "Pembayaran Kasir",
      });
      setIsPaymentOpen(false);
      setPaymentAmount("");
      setPaymentNotes("");
      setActionSuccess("Pembayaran berhasil dicatat.");
      fetchReservation();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal mencatat transaksi.");
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleRefund = async (e) => {
    e.preventDefault();
    setPaymentLoading(true);
    try {
      await api.post("/transactions", {
        reservation_id: parseInt(id, 10),
        transaction_type: "REFUND",
        amount: parseFloat(paymentAmount),
        cash_flow_direction: "CASH_OUT",
        payment_method: paymentMethod,
        notes: paymentNotes || "Pengembalian dana (Refund)",
      });
      setIsRefundOpen(false);
      setPaymentAmount("");
      setPaymentNotes("");
      setActionSuccess("Pengembalian dana (refund) berhasil dicatat sebagai pengeluaran kas.");
      fetchReservation();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal memproses refund.");
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 text-sm">
        Memuat detail reservasi...
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="p-12 text-center text-slate-500">
        Data reservasi tidak ditemukan.
      </div>
    );
  }

  // Calculate totals
  const totalBill =
    parseFloat(reservation.gross_room_amount || 0) +
    parseFloat(reservation.early_check_in_fee || 0) +
    parseFloat(reservation.late_check_out_fee || 0);

  const totalPaid = (reservation.transactions || [])
    .filter((t) => t.cash_flow_direction === "CASH_IN")
    .reduce((acc, t) => acc + parseFloat(t.amount || 0), 0);

  const totalRefunded = (reservation.transactions || [])
    .filter((t) => t.transaction_type === "REFUND")
    .reduce((acc, t) => acc + parseFloat(t.amount || 0), 0);

  const balanceDue = totalBill - totalPaid + totalRefunded;

  const firstNight = reservation.stays?.[0]?.nightly_rate || 0;
  const lastNight = reservation.stays?.[reservation.stays.length - 1]?.nightly_rate || 0;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/reservasi")}
            className="rounded-full"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-mono">
                {reservation.booking_code}
              </h1>
              <StatusBadge status={reservation.reservation_status} />
              <ChannelBadge
                code={reservation.bookingChannel?.code}
                name={reservation.bookingChannel?.name}
              />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tamu: <span className="font-semibold text-slate-800">{reservation.guest?.full_name}</span> | Dibuat:{" "}
              {new Date(reservation.created_at).toLocaleDateString("id-ID")}
            </p>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {["RESERVED", "CHECKED_IN"].includes(reservation.reservation_status) && (
            <Button
              onClick={() => setIsExtendOpen(true)}
              variant="outline"
              className="gap-1.5 text-xs h-9 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Perpanjang Inap</span>
            </Button>
          )}

          {reservation.reservation_status === "RESERVED" && (
            <>
              <Button
                onClick={handleCheckIn}
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs h-9"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Check-In</span>
              </Button>
              <Button
                variant="outline"
                onClick={handleCancel}
                className="text-rose-600 hover:text-rose-700 border-rose-200 hover:bg-rose-50 text-xs h-9 gap-1.5"
              >
                <XCircle className="w-4 h-4" />
                <span>Batalkan</span>
              </Button>
            </>
          )}

          {reservation.reservation_status === "CHECKED_IN" && (
            <>
              <Button
                onClick={() => setIsRoomMoveOpen(true)}
                variant="outline"
                className="gap-1.5 text-xs h-9 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
              >
                <ArrowRightLeft className="w-4 h-4" />
                <span>Pindah Kamar</span>
              </Button>

              <Button
                onClick={() => setIsPenaltyOpen(true)}
                variant="outline"
                className="gap-1.5 text-xs h-9 border-amber-200 text-amber-700 hover:bg-amber-50"
              >
                <Clock className="w-4 h-4" />
                <span>ECI / LCO</span>
              </Button>

              <Button
                onClick={handleCheckOut}
                className="bg-slate-800 hover:bg-slate-900 text-white gap-1.5 text-xs h-9"
              >
                <LogOut className="w-4 h-4" />
                <span>Check-Out</span>
              </Button>
            </>
          )}

          <Button
            onClick={() => setIsPaymentOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 text-xs h-9"
          >
            <CreditCard className="w-4 h-4" />
            <span>Bayar / Kasir</span>
          </Button>

          {totalPaid > 0 && reservation.reservation_status === "CANCELLED" && (
            <Button
              onClick={() => setIsRefundOpen(true)}
              variant="outline"
              className="text-purple-600 border-purple-200 hover:bg-purple-50 gap-1.5 text-xs h-9"
            >
              <span>Refund Dana</span>
            </Button>
          )}
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid: Details + Billing */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Guest details & Stays History */}
        <div className="lg:col-span-2 space-y-6">
          {/* Guest Card */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-800">
                <User className="w-4 h-4 text-indigo-600" />
                <span>Informasi Tamu</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-slate-500">Nama Lengkap</span>
                <p className="font-semibold text-slate-900 text-sm mt-0.5">
                  {reservation.guest?.full_name}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Jenis Kelamin</span>
                <p className="font-semibold text-slate-900 text-sm mt-0.5">
                  {reservation.guest?.gender === "FEMALE" ? "Perempuan" : "Laki-laki"}
                </p>
              </div>
              <div>
                <span className="text-slate-500">No. WhatsApp / HP</span>
                <p className="font-semibold text-slate-900 text-sm mt-0.5">
                  {reservation.guest?.phone_whatsapp || "-"}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Identitas</span>
                <p className="font-semibold text-slate-900 text-sm mt-0.5">
                  {reservation.guest?.identity_type}: {reservation.guest?.identity_number || "-"}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Stays History / Timeline (Supports Room Move) */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-800">
                <BedDouble className="w-4 h-4 text-indigo-600" />
                <span>Jadwal & Histori Menginap (Stays)</span>
              </CardTitle>
              <span className="text-xs text-slate-500 font-medium">
                {reservation.stays?.length || 0} Malam
              </span>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">Tanggal</th>
                      <th className="px-4 py-2.5">Kamar / Bed</th>
                      <th className="px-4 py-2.5">Tarif Malam</th>
                      <th className="px-4 py-2.5">Status Hari Inap</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(reservation.stays || []).map((stay) => {
                      let statusBadgeClass = "bg-emerald-50 text-emerald-700";
                      let statusText = "Aktif";

                      if (stay.stay_status === "MOVED_FROM") {
                        statusBadgeClass = "bg-amber-50 text-amber-700 line-through";
                        statusText = "Pindah Kamar";
                      } else if (stay.stay_status === "RELEASED_BY_CANCEL") {
                        statusBadgeClass = "bg-rose-50 text-rose-700";
                        statusText = "Dibatalkan";
                      }

                      return (
                        <tr key={stay.id} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {new Date(stay.stay_date).toLocaleDateString("id-ID", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {stay.unit?.unit_name} — {stay.unit?.room_type_label}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {formatRupiah(stay.nightly_rate)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${statusBadgeClass}`}
                            >
                              {statusText}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Transactions / Cashier History */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-800">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>Riwayat Pembayaran & Kasir</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {(reservation.transactions || []).length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-600">
                  Belum ada transaksi pembayaran.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5">Waktu</th>
                        <th className="px-4 py-2.5">Tipe</th>
                        <th className="px-4 py-2.5">Metode</th>
                        <th className="px-4 py-2.5">Catatan</th>
                        <th className="px-4 py-2.5 text-right">Jumlah</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reservation.transactions.map((t) => (
                        <tr key={t.id}>
                          <td className="px-4 py-3 text-slate-600">
                            {new Date(t.created_at).toLocaleString("id-ID")}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {t.transaction_type}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-medium text-[10px]">
                              {t.payment_method}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{t.notes || "-"}</td>
                          <td
                            className={`px-4 py-3 text-right font-bold ${
                              t.cash_flow_direction === "CASH_IN"
                                ? "text-emerald-700"
                                : "text-rose-600"
                            }`}
                          >
                            {t.cash_flow_direction === "CASH_IN" ? "+" : "-"} {formatRupiah(t.amount)}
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

        {/* Right Column (1 Col): Billing Breakdown */}
        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm sticky top-24">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold flex items-center justify-between text-slate-800">
                <span>Ringkasan Finansial</span>
                <StatusBadge status={reservation.payment_status} type="payment" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 text-xs">
              <div className="space-y-2.5">
                <div className="flex justify-between text-slate-600">
                  <span>Biaya Kamar Dasar</span>
                  <span className="font-semibold text-slate-900">
                    {formatRupiah(reservation.gross_room_amount)}
                  </span>
                </div>

                {parseFloat(reservation.early_check_in_fee || 0) > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>Biaya Early Check-In (ECI)</span>
                    <span className="font-semibold">
                      + {formatRupiah(reservation.early_check_in_fee)}
                    </span>
                  </div>
                )}

                {parseFloat(reservation.late_check_out_fee || 0) > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>Biaya Late Check-Out (LCO)</span>
                    <span className="font-semibold">
                      + {formatRupiah(reservation.late_check_out_fee)}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-slate-900">
                  <span>Total Tagihan</span>
                  <span className="text-indigo-600">{formatRupiah(totalBill)}</span>
                </div>
              </div>

              {/* Payments & Balance */}
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <div className="flex justify-between text-slate-600">
                  <span>Total Sudah Dibayar</span>
                  <span className="font-semibold text-emerald-700">
                    {formatRupiah(totalPaid)}
                  </span>
                </div>

                {totalRefunded > 0 && (
                  <div className="flex justify-between text-purple-700">
                    <span>Total Refund</span>
                    <span className="font-semibold">
                      - {formatRupiah(totalRefunded)}
                    </span>
                  </div>
                )}

                <div className="p-3 bg-slate-50 rounded-lg flex justify-between items-center text-sm font-bold border border-slate-200">
                  <span className="text-slate-800">Sisa Tagihan:</span>
                  <span
                    className={balanceDue <= 0 ? "text-emerald-700" : "text-rose-600"}
                  >
                    {formatRupiah(balanceDue <= 0 ? 0 : balanceDue)}
                  </span>
                </div>
              </div>

              {/* OTA & Net Info */}
              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
                <div className="flex justify-between">
                  <span>Komisi OTA Channel</span>
                  <span>- {formatRupiah(reservation.ota_fee_amount)}</span>
                </div>
                <div className="flex justify-between font-medium text-slate-600">
                  <span>Laba Bersih Reservasi</span>
                  <span>{formatRupiah(reservation.net_revenue_amount)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Room Move Sheet */}
      <RoomMoveSheet
        isOpen={isRoomMoveOpen}
        onClose={() => setIsRoomMoveOpen(false)}
        reservationId={id}
        units={units}
        currentStays={reservation.stays}
        onSuccess={() => {
          setActionSuccess("Pindah kamar berhasil diproses.");
          fetchReservation();
        }}
      />

      {/* Penalty Sheet (ECI / LCO) */}
      <PenaltySheet
        isOpen={isPenaltyOpen}
        onClose={() => setIsPenaltyOpen(false)}
        reservationId={id}
        firstNightRate={firstNight}
        lastNightRate={lastNight}
        onSuccess={() => {
          setActionSuccess("Biaya ECI/LCO berhasil ditambahkan ke tagihan.");
          fetchReservation();
        }}
      />

      {/* Payment Dialog */}
      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Input Pembayaran Kasir
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddPayment} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="payAmount">Nominal Bayar (Rp) *</Label>
              <Input
                id="payAmount"
                type="number"
                required
                placeholder={balanceDue > 0 ? balanceDue.toString() : "0"}
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="payMethod">Metode Pembayaran *</Label>
              <select
                id="payMethod"
                className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="CASH">Cash (Tunai)</option>
                <option value="QRIS">QRIS</option>
                <option value="TRANSFER">Transfer Bank</option>
                <option value="OTA_VCC">OTA VCC (Virtual Card)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="payNotes">Catatan Transaksi</Label>
              <Input
                id="payNotes"
                placeholder="Contoh: DP 50%, Pelunasan check-in, dll"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPaymentOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={paymentLoading}
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                {paymentLoading ? "Menyimpan..." : "Simpan Pembayaran"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Refund Dialog */}
      <Dialog open={isRefundOpen} onOpenChange={setIsRefundOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Input Pengembalian Dana (Refund)
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRefund} className="space-y-4 py-2">
            <div className="p-3 bg-purple-50 text-purple-800 text-xs rounded-lg">
              Transaksi refund akan dicatat sebagai <strong>CASH_OUT</strong> pada laporan kas harian agar neraca kasir tetap seimbang.
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="refundAmount">Nominal Refund (Rp) *</Label>
              <Input
                id="refundAmount"
                type="number"
                required
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="refundMethod">Metode Pengembalian *</Label>
              <select
                id="refundMethod"
                className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="CASH">Cash (Tunai)</option>
                <option value="TRANSFER">Transfer Bank</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="refundNotes">Alasan Refund</Label>
              <Input
                id="refundNotes"
                placeholder="Contoh: Tamu membatalkan karena emergency"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsRefundOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={paymentLoading}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                {paymentLoading ? "Memproses..." : "Konfirmasi Refund"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {/* Extend Stay Sheet */}
      <ExtendStaySheet
        isOpen={isExtendOpen}
        onClose={() => setIsExtendOpen(false)}
        reservationId={id}
        unitName={reservation.stays?.[0]?.unit?.unit_name || "Unit"}
        nightlyRate={parseFloat(reservation.stays?.[reservation.stays.length - 1]?.nightly_rate || 0)}
        currentCheckOutDate={reservation.stays?.[reservation.stays.length - 1]?.stay_date}
        onSuccess={(msg) => {
          setActionSuccess(msg || "Berhasil memperpanjang menginap!");
          fetchReservation();
        }}
      />
    </div>
  );
}
