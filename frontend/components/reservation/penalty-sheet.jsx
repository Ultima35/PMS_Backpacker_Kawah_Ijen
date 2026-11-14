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
import { Clock, AlertCircle } from "lucide-react";

export default function PenaltySheet({
  isOpen,
  onClose,
  reservationId,
  firstNightRate = 0,
  lastNightRate = 0,
  onSuccess,
}) {
  const [penaltyType, setPenaltyType] = useState("ECI_30");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const calculateEstimate = () => {
    switch (penaltyType) {
      case "ECI_30":
        return firstNightRate * 0.3;
      case "ECI_50":
        return firstNightRate * 0.5;
      case "LCO_30":
        return lastNightRate * 0.3;
      case "LCO_50":
        return lastNightRate * 0.5;
      default:
        return 0;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post(`/reservations/${reservationId}/penalty`, {
        type: penaltyType,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || "Gagal menerapkan biaya ECI/LCO."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="sm:max-w-xl mx-auto rounded-t-2xl p-6">
        <SheetHeader className="text-left mb-4">
          <SheetTitle className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Clock className="w-5 h-5 text-indigo-600" />
            <span>Terapkan Early Check-In (ECI) / Late Check-Out (LCO)</span>
          </SheetTitle>
          <SheetDescription className="text-xs text-slate-500">
            Pilih persentase penalti sesuai jam kedatangan awal atau keterlambatan keluar tamu.
          </SheetDescription>
        </SheetHeader>

        {error && (
          <div className="mb-4 flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Pilih Jenis Denda / Biaya Tambahan</Label>
            <div className="grid grid-cols-2 gap-3">
              <label
                className={`p-3 border rounded-xl cursor-pointer transition-colors ${
                  penaltyType === "ECI_30"
                    ? "border-indigo-600 bg-indigo-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="penalty"
                  value="ECI_30"
                  checked={penaltyType === "ECI_30"}
                  onChange={() => setPenaltyType("ECI_30")}
                  className="sr-only"
                />
                <div className="font-semibold text-xs text-slate-900">ECI 30%</div>
                <div className="text-[11px] text-slate-500 mt-0.5">30% Malam Pertama</div>
                <div className="text-xs font-bold text-indigo-600 mt-1">
                  + {formatRupiah(firstNightRate * 0.3)}
                </div>
              </label>

              <label
                className={`p-3 border rounded-xl cursor-pointer transition-colors ${
                  penaltyType === "ECI_50"
                    ? "border-indigo-600 bg-indigo-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="penalty"
                  value="ECI_50"
                  checked={penaltyType === "ECI_50"}
                  onChange={() => setPenaltyType("ECI_50")}
                  className="sr-only"
                />
                <div className="font-semibold text-xs text-slate-900">ECI 50%</div>
                <div className="text-[11px] text-slate-500 mt-0.5">50% Malam Pertama</div>
                <div className="text-xs font-bold text-indigo-600 mt-1">
                  + {formatRupiah(firstNightRate * 0.5)}
                </div>
              </label>

              <label
                className={`p-3 border rounded-xl cursor-pointer transition-colors ${
                  penaltyType === "LCO_30"
                    ? "border-indigo-600 bg-indigo-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="penalty"
                  value="LCO_30"
                  checked={penaltyType === "LCO_30"}
                  onChange={() => setPenaltyType("LCO_30")}
                  className="sr-only"
                />
                <div className="font-semibold text-xs text-slate-900">LCO 30%</div>
                <div className="text-[11px] text-slate-500 mt-0.5">30% Malam Terakhir</div>
                <div className="text-xs font-bold text-indigo-600 mt-1">
                  + {formatRupiah(lastNightRate * 0.3)}
                </div>
              </label>

              <label
                className={`p-3 border rounded-xl cursor-pointer transition-colors ${
                  penaltyType === "LCO_50"
                    ? "border-indigo-600 bg-indigo-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="penalty"
                  value="LCO_50"
                  checked={penaltyType === "LCO_50"}
                  onChange={() => setPenaltyType("LCO_50")}
                  className="sr-only"
                />
                <div className="font-semibold text-xs text-slate-900">LCO 50%</div>
                <div className="text-[11px] text-slate-500 mt-0.5">50% Malam Terakhir</div>
                <div className="text-xs font-bold text-indigo-600 mt-1">
                  + {formatRupiah(lastNightRate * 0.5)}
                </div>
              </label>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg flex justify-between items-center text-sm border border-slate-200">
            <span className="text-xs text-slate-600">Total Biaya Tambahan:</span>
            <span className="font-bold text-indigo-600">
              {formatRupiah(calculateEstimate())}
            </span>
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
              {loading ? "Menambahkan..." : "Terapkan Biaya Tambahan"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
