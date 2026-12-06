"use client";

import { useState } from "react";
import api from "@/lib/api";
import { GENDER_POLICY_LABELS } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BedDouble, AlertCircle } from "lucide-react";

export default function RoomMoveSheet({
  isOpen,
  onClose,
  reservationId,
  units,
  currentStays,
  onSuccess,
}) {
  const [newUnitId, setNewUnitId] = useState("");
  const [fromDate, setFromDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [newNightlyRate, setNewNightlyRate] = useState(150000);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newUnitId) {
      setError("Pilih unit kamar tujuan.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      await api.post(`/reservations/${reservationId}/room-move`, {
        new_unit_id: parseInt(newUnitId, 10),
        from_date: fromDate,
        new_nightly_rate: parseFloat(newNightlyRate),
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal memproses pindah kamar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="sm:max-w-xl mx-auto rounded-t-2xl p-6">
        <SheetHeader className="text-left mb-4">
          <SheetTitle className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <BedDouble className="w-5 h-5 text-indigo-600" />
            <span>Pindah Kamar (Room Move / Upgrade)</span>
          </SheetTitle>
          <SheetDescription className="text-xs text-slate-500">
            Nomor invoice tetap sama. Tanggal inap mulai dari tanggal pindah akan dialihkan ke unit kamar baru.
          </SheetDescription>
        </SheetHeader>

        {error && (
          <div className="mb-4 flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="fromDate">Mulai Tanggal Pindah *</Label>
            <Input
              id="fromDate"
              type="date"
              required
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="newUnit">Kamar / Bed Tujuan Baru *</Label>
            <select
              id="newUnit"
              className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={newUnitId}
              onChange={(e) => setNewUnitId(e.target.value)}
              required
            >
              <option value="">-- Pilih Kamar Tujuan --</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.unit_name} — {u.room_type_label} ({GENDER_POLICY_LABELS[u.gender_policy] || u.gender_policy})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="newRate">Tarif Malam Kamar Baru (Rp) *</Label>
            <Input
              id="newRate"
              type="number"
              required
              value={newNightlyRate}
              onChange={(e) => setNewNightlyRate(e.target.value)}
            />
            <p className="text-[11px] text-slate-500">
              Sistem akan otomatis menyesuaikan total invoice dengan tarif baru ini.
            </p>
          </div>

          <SheetFooter className="pt-4 flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 font-semibold"
            >
              {loading ? "Menyimpan..." : "Konfirmasi Pindah Kamar"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
