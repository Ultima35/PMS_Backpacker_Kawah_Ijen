"use client";

import { useState } from "react";
import Link from "next/link";
import { format, addDays, isSameDay } from "date-fns";
import { id } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { formatRupiah } from "@/components/common/currency-format";
import { GENDER_POLICY_LABELS } from "@/lib/utils";
import StatusBadge from "@/components/common/status-badge";
import { Calendar, ArrowRight, BedDouble } from "lucide-react";

export default function TapeChartGrid({ units, availabilityData, startDate, daysCount = 14 }) {
  const [selectedCell, setSelectedCell] = useState(null);

  // Generate date array
  const dateList = Array.from({ length: daysCount }, (_, i) => addDays(startDate, i));

  // Helper to find booking info for a unit on a given date
  const getBookingForUnitAndDate = (unitId, date) => {
    if (!availabilityData) return null;
    const dateStr = format(date, "yyyy-MM-dd");

    const dataList = Array.isArray(availabilityData)
      ? availabilityData
      : (availabilityData?.units || availabilityData?.data || []);

    if (!Array.isArray(dataList)) return null;

    // Search in availabilityData
    for (const item of dataList) {
      if (item.unit_id === unitId || item.unit?.id === unitId || item.id === unitId) {
        if (item.stays && Array.isArray(item.stays)) {
          const stay = item.stays.find((s) => s.stay_date === dateStr && s.stay_status === "ACTIVE");
          if (stay) return stay;
        }
      }
    }
    return null;
  };

  const handleCellClick = (unit, date, booking) => {
    setSelectedCell({
      unit,
      date,
      booking,
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Legend Bar */}
      <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-4 text-xs">
        <span className="font-semibold text-slate-700">Keterangan:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-emerald-50 border border-emerald-200 inline-block" />
          <span className="text-slate-600">Tersedia (Buka)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-blue-500 inline-block" />
          <span className="text-slate-600">Reserved (Res)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-emerald-600 inline-block" />
          <span className="text-slate-600">Checked In (In)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-purple-600 inline-block" />
          <span className="text-slate-600">House Use (HU)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-slate-400 inline-block" />
          <span className="text-slate-600">Maintenance</span>
        </div>
      </div>

      {/* Main Gantt / Tape Chart View with smooth horizontal scroll */}
      <div className="overflow-x-auto touch-pan-x" style={{ WebkitOverflowScrolling: "touch" }}>
        <table className="w-full border-collapse text-xs select-none">
          {/* Header Dates */}
          <thead>
            <tr className="bg-slate-100/80 border-b border-slate-200">
              <th className="sticky left-0 z-20 bg-slate-100 px-2.5 sm:px-4 py-3 text-left font-bold text-slate-700 min-w-[120px] sm:min-w-[160px] border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                Kamar / Bed
              </th>
              {dateList.map((d, index) => {
                const isToday = isSameDay(d, new Date());
                return (
                  <th
                    key={index}
                    className={`px-3 py-2 text-center min-w-[75px] font-semibold border-r border-slate-200/60 ${
                      isToday ? "bg-indigo-50/80 text-indigo-700" : "text-slate-600"
                    }`}
                  >
                    <div className="text-[10px] uppercase">{format(d, "EEE", { locale: id })}</div>
                    <div className="text-sm font-bold">{format(d, "d MMM")}</div>
                  </th>
                );
              })}
            </tr>
          </thead>

          {/* Body Units */}
          <tbody className="divide-y divide-slate-100">
            {units.map((unit) => (
                <tr key={unit.id} className="hover:bg-slate-50/60 transition-colors">
                  {/* Sticky Unit Column */}
                  <td className="sticky left-0 z-10 bg-white px-2.5 sm:px-4 py-2.5 font-medium text-slate-800 border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                    <div className="flex items-center gap-2">
                      <BedDouble className="w-4 h-4 text-slate-500 flex-shrink-0 hidden sm:block" />
                      <div className="truncate">
                        <div className="font-semibold text-xs text-slate-900 leading-tight">
                          {unit.unit_name}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          {unit.room_type_label}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Date Cells */}
                  {dateList.map((d, dIdx) => {
                    const booking = getBookingForUnitAndDate(unit.id, d);
                    const isToday = isSameDay(d, new Date());

                    let cellColor = "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200";
                    let label = "Buka";
                    let statusText = "Tersedia";

                    if (booking) {
                      const resStatus = booking.reservation?.reservation_status;
                      if (resStatus === "CHECKED_IN") {
                        cellColor = "bg-emerald-600 hover:bg-emerald-700 text-white font-medium";
                        label = "In";
                        statusText = `Checked In (${booking.reservation?.guest?.full_name || "Tamu"})`;
                      } else if (resStatus === "HOUSE_USE") {
                        cellColor = "bg-purple-600 hover:bg-purple-700 text-white font-medium";
                        label = "HU";
                        statusText = "House Use";
                      } else {
                        cellColor = "bg-blue-500 hover:bg-blue-600 text-white font-medium";
                        label = "Res";
                        statusText = `Reserved (${booking.reservation?.guest?.full_name || "Tamu"})`;
                      }
                    }

                    const cellAriaLabel = `${label} — ${unit.unit_name}, ${format(d, "d MMMM yyyy", { locale: id })}, ${statusText}`;

                    return (
                      <td
                        key={dIdx}
                        className={`p-1.5 text-center border-r border-slate-100 ${
                          isToday ? "ring-1 ring-inset ring-indigo-300" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleCellClick(unit, d, booking)}
                          aria-label={cellAriaLabel}
                          className={`w-full h-8 rounded flex items-center justify-center text-[11px] shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1 ${cellColor}`}
                        >
                          {label}
                        </button>
                      </td>
                    );
                  })}
                </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Detail Dialog on Cell Click */}
      {selectedCell && (
        <Dialog open={!!selectedCell} onOpenChange={() => setSelectedCell(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <span>
                  {selectedCell.unit.unit_name} — {format(selectedCell.date, "EEEE, dd MMMM yyyy", { locale: id })}
                </span>
              </DialogTitle>
            </DialogHeader>

            {selectedCell.booking ? (
              <div className="space-y-4 py-2">
                <div className="p-4 bg-slate-50 rounded-lg space-y-2 border border-slate-200">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500">Status Inap</span>
                    <StatusBadge
                      status={selectedCell.booking.reservation?.reservation_status || "RESERVED"}
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500">Kode Booking</span>
                    <span className="font-mono font-bold text-xs text-indigo-600">
                      {selectedCell.booking.reservation?.booking_code}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500">Nama Tamu</span>
                    <span className="font-semibold text-xs text-slate-800">
                      {selectedCell.booking.reservation?.guest?.full_name || "Tamu"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500">Tarif Malam Ini</span>
                    <span className="font-semibold text-xs text-slate-800">
                      {formatRupiah(selectedCell.booking.nightly_rate)}
                    </span>
                  </div>
                </div>

                <DialogFooter className="flex gap-2 sm:justify-end">
                  <Button asChild className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 gap-1.5 text-xs">
                    <Link href={`/reservasi/${selectedCell.booking.reservation?.id}`}>
                      <span>Buka Detail Reservasi</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Button>
                </DialogFooter>
              </div>
            ) : (
              <div className="space-y-4 py-2">
                <div className="p-4 bg-emerald-50 text-emerald-800 rounded-lg text-sm border border-emerald-200">
                  <p className="font-semibold">Unit ini tersedia untuk dipesan</p>
                  <p className="text-xs text-emerald-700 mt-1">
                    Kategori: {selectedCell.unit.room_type_label} ({GENDER_POLICY_LABELS[selectedCell.unit.gender_policy] || selectedCell.unit.gender_policy})
                  </p>
                </div>

                <DialogFooter>
                  <Button asChild className="w-full bg-indigo-600 hover:bg-indigo-700 text-xs">
                    <Link
                      href={`/reservasi/new?unit_id=${selectedCell.unit.id}&date=${format(
                        selectedCell.date,
                        "yyyy-MM-dd"
                      )}`}
                    >
                      Buat Reservasi di Unit Ini
                    </Link>
                  </Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
