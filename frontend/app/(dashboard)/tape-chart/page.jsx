"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { format, addDays, subDays } from "date-fns";
import { id } from "date-fns/locale";
import TapeChartGrid from "@/components/tape-chart/tape-chart-grid";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Calendar, RefreshCw } from "lucide-react";

export default function TapeChartPage() {
  const [startDate, setStartDate] = useState(new Date());
  const [units, setUnits] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("ALL"); // ALL, DORM, PRIVATE

  const daysCount = 14;

  const fetchData = async () => {
    setLoading(true);
    try {
      const startStr = format(startDate, "yyyy-MM-dd");
      const endStr = format(addDays(startDate, daysCount - 1), "yyyy-MM-dd");

      // Fetch units
      const resUnits = await api.get("/units");
      const allUnits = resUnits.data?.data || resUnits.data || [];

      // Flatten units (if dorms return beds) so all 14 bookable units are included
      const flatBookable = [];
      allUnits.forEach((u) => {
        if (u.unit_category === "PRIVATE_ROOM" || u.unit_category === "DORM_BED") {
          flatBookable.push(u);
        }
        if (u.beds && Array.isArray(u.beds)) {
          u.beds.forEach((b) => flatBookable.push(b));
        }
      });

      setUnits(flatBookable);

      // Fetch availability matrix
      const resAvail = await api.get(`/availability?start_date=${startStr}&end_date=${endStr}`);
      const rawAvail = resAvail.data?.data || resAvail.data?.units || resAvail.data || [];
      setAvailability(Array.isArray(rawAvail) ? rawAvail : (rawAvail.units || []));
    } catch (err) {
      console.error("Failed to load tape chart data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [startDate]);

  const filteredUnits = units.filter((u) => {
    if (filterType === "DORM") return u.unit_category === "DORM_BED";
    if (filterType === "PRIVATE") return u.unit_category === "PRIVATE_ROOM";
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tape Chart / Kalender Kamar
          </h1>
          <p className="text-sm text-slate-500">
            Gantt chart ketersediaan 14 unit Backpacker Kawah Ijen Homestay & Dormitory.
          </p>
        </div>

        {/* Navigation & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white border border-slate-200 rounded-lg p-1 shadow-sm">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="7 hari sebelumnya"
              className="h-8 w-8"
              onClick={() => setStartDate((prev) => subDays(prev, 7))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-xs font-semibold px-3"
              onClick={() => setStartDate(new Date())}
            >
              Hari Ini
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="7 hari berikutnya"
              className="h-8 w-8"
              onClick={() => setStartDate((prev) => addDays(prev, 7))}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={loading}
            className="h-9 gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setFilterType("ALL")}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            filterType === "ALL"
              ? "bg-indigo-600 text-white"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          Semua Unit (14)
        </button>
        <button
          onClick={() => setFilterType("DORM")}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            filterType === "DORM"
              ? "bg-indigo-600 text-white"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          Dormitory Beds (8)
        </button>
        <button
          onClick={() => setFilterType("PRIVATE")}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            filterType === "PRIVATE"
              ? "bg-indigo-600 text-white"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          Kamar Privat (6)
        </button>
      </div>

      {/* Tape Chart Grid */}
      {loading ? (
        <div className="bg-white rounded-xl p-12 text-center text-slate-500 border border-slate-200">
          <div className="inline-block w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm font-medium">Memuat jadwal ketersediaan...</p>
        </div>
      ) : (
        <TapeChartGrid
          units={filteredUnits}
          availabilityData={availability}
          startDate={startDate}
          daysCount={daysCount}
        />
      )}
    </div>
  );
}
