"use client";

import { useState } from "react";
import api from "@/lib/api";
import { formatRupiah } from "@/components/common/currency-format";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { CalendarPlus, AlertCircle, CheckCircle2, BedDouble, Calendar } from "lucide-react";

export default function ExtendStaySheet({
  isOpen,
  onClose,
  reservationId,
  unitName = "",
  nightlyRate = 0,
  currentCheckOutDate = "",
  onSuccess,
}) {
  const [additionalNights, setAdditionalNights] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [recordPaymentNow, setRecordPaymentNow] = useState(true);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const totalCost = additionalNights * nightlyRate;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload = {
        additional_nights: parseInt(additionalNights, 10),
        nightly_rate: nightlyRate,
        payment_method: recordPaymentNow ? paymentMethod : null,
        notes: notes || `Perpanjangan inap +${additionalNights} malam (${unitName})`,
      };

      const res = await api.post(`/v1/reservations/${reservationId}/extend`, payload);
      if (res.data?.success) {
        onSuccess(res.data.message || "Berhasil memperpanjang menginap!");
        onClose();
      }
    } catch (err) {
      console.error("Extend stay error:", err);
      setError(err.response?.data?.message || "Gagal memperpanjang reservasi. Periksa ketersediaan kamar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="sm:max-w-xl mx-auto rounded-t-3xl p-6 bg-white border-t border-slate-200">
        <SheetHeader className="text-left mb-4">
          <SheetTitle className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <span>Perpanjang Masa Inap (Extend Stay)</span>
          </SheetTitle>
          <SheetDescription className="text-xs text-slate-500">
            Tambahkan malam inap pada unit <span className="font-semibold text-slate-700">{unitName}</span> tanpa mengubah ID reservasi.
          </SheetDescription>
        </SheetHeader>

        {error && (
          <div className="mb-4 flex items-center gap-2 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Summary Box */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Unit Kamar / Bed:</span>
              <span className="font-bold text-slate-900">{unitName}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Tarif per Malam:</span>
              <span className="font-semibold text-slate-900">{formatRupiah(nightlyRate)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Check-out Saat Ini:</span>
              <span className="font-medium text-slate-700">{currentCheckOutDate || "-"}</span>
            </div>
          </div>

          {/* Nights Selector */}
          <div>
            <Label className="text-xs font-bold text-slate-700 block mb-1.5">
              Jumlah Malam Tambahan:
            </Label>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setAdditionalNights(n)}
                  className={`py-2.5 rounded-xl text-xs font-bold transition-all border ${
                    additionalNights === n
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  +{n} Malam
                </button>
              ))}
            </div>
          </div>

          {/* Total Cost Display */}
          <div className="p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-xl flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-900">
              Total Biaya Tambahan ({additionalNights} malam):
            </span>
            <span className="text-base font-extrabold text-indigo-700">
              {formatRupiah(totalCost)}
            </span>
          </div>

          {/* Payment collection option */}
          <div className="space-y-2 pt-1 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={recordPaymentNow}
                onChange={(e) => setRecordPaymentNow(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>Catat Pelunasan Sekarang di Kasir</span>
            </label>

            {recordPaymentNow && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div>
                  <Label className="text-[11px] font-medium text-slate-600 block mb-1">
                    Metode Pembayaran
                  </Label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="CASH">Tunai (Cash Kasir)</option>
                    <option value="TRANSFER_BCA">Transfer Bank BCA</option>
                    <option value="QRIS">QRIS</option>
                    <option value="OTA_SETTLEMENT">OTA Settlement</option>
                  </select>
                </div>
                <div>
                  <Label className="text-[11px] font-medium text-slate-600 block mb-1">
                    Catatan Kasir
                  </Label>
                  <input
                    type="text"
                    placeholder="Misal: Tamu bayar tunai di front desk"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <SheetFooter className="pt-3">
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl shadow-sm text-xs sm:text-sm"
            >
              {loading ? "Memproses Ketersediaan..." : `Konfirmasi Perpanjang (${formatRupiah(totalCost)})`}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
