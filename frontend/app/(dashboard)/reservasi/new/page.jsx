"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { formatRupiah } from "@/components/common/currency-format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CalendarDays,
  User,
  BedDouble,
  DollarSign,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

export default function NewReservationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialUnitId = searchParams.get("unit_id") || "";
  const initialDate = searchParams.get("date") || new Date().toISOString().split("T")[0];

  // Form states
  const [guestName, setGuestName] = useState("");
  const [guestGender, setGuestGender] = useState("FEMALE");
  const [guestPhone, setGuestPhone] = useState("");
  const [identityType, setIdentityType] = useState("KTP");
  const [identityNumber, setIdentityNumber] = useState("");

  const [unitId, setUnitId] = useState(initialUnitId);
  const [channelId, setChannelId] = useState("");
  const [checkInDate, setCheckInDate] = useState(initialDate);
  const [checkOutDate, setCheckOutDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [nightlyRate, setNightlyRate] = useState(150000);

  // Data states
  const [units, setUnits] = useState([]);
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function loadMasterData() {
      try {
        const [resUnits, resChannels] = await Promise.all([
          api.get("/units"),
          api.get("/booking-channels"),
        ]);
        const allUnits = resUnits.data?.data || resUnits.data || [];
        // Flatten units so all 14 bookable units (8 beds + 6 private rooms) are available
        const bookable = [];
        allUnits.forEach((u) => {
          if (u.unit_category === "PRIVATE_ROOM" || u.unit_category === "DORM_BED") {
            bookable.push(u);
          }
          if (u.beds && Array.isArray(u.beds)) {
            u.beds.forEach((b) => bookable.push(b));
          }
        });
        setUnits(bookable);
        if (initialUnitId) {
          setUnitId(initialUnitId);
        } else if (bookable.length > 0) {
          setUnitId(bookable[0].id.toString());
        }

        const ch = resChannels.data?.data || resChannels.data || [];
        setChannels(ch);
        if (ch.length > 0) {
          // Default to Walk-In or WhatsApp
          const walkIn = ch.find((c) => c.code === "WALK_IN") || ch[0];
          setChannelId(walkIn.id.toString());
        }
      } catch (err) {
        console.error("Failed to load options:", err);
      }
    }
    loadMasterData();
  }, [initialUnitId]);

  // Calculations
  const selectedUnit = units.find((u) => u.id.toString() === unitId.toString());
  const selectedChannel = channels.find((c) => c.id.toString() === channelId.toString());

  // Auto-populate base_price from unit settings
  useEffect(() => {
    if (selectedUnit && selectedUnit.base_price && parseFloat(selectedUnit.base_price) > 0) {
      setNightlyRate(parseFloat(selectedUnit.base_price));
    }
  }, [unitId, units]);

  // Calculate nights
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);
  const nights = Math.max(1, Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24)));

  const isHouseUse = selectedChannel?.code === "HOUSE_USE";
  const grossRoomAmount = isHouseUse ? 0 : nightlyRate * nights;
  const feePercentage = isHouseUse ? 0 : parseFloat(selectedChannel?.default_fee_percentage || 0);
  const otaFeeAmount = (grossRoomAmount * feePercentage) / 100;
  const netRevenueAmount = grossRoomAmount - otaFeeAmount;

  // Gender validation for dorm
  const isDormBed = selectedUnit?.unit_category === "DORM_BED";
  const genderMismatch =
    isDormBed &&
    selectedUnit?.gender_policy !== "MIXED" &&
    ((selectedUnit?.gender_policy === "FEMALE_ONLY" && guestGender !== "FEMALE") ||
      (selectedUnit?.gender_policy === "MALE_ONLY" && guestGender !== "MALE"));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (genderMismatch) {
      setError(
        `Unit ini khusus ${
          selectedUnit.gender_policy === "FEMALE_ONLY" ? "Perempuan" : "Laki-laki"
        }, tetapi jenis kelamin tamu yang dipilih adalah ${guestGender}.`
      );
      return;
    }

    if (new Date(checkOutDate) <= new Date(checkInDate)) {
      setError("Tanggal Check-Out harus setelah Tanggal Check-In.");
      return;
    }

    setLoading(true);

    try {
      // 1. Create or Find Guest
      const guestRes = await api.post("/guests", {
        full_name: guestName,
        gender: guestGender,
        phone_whatsapp: guestPhone,
        identity_type: identityType,
        identity_number: identityNumber,
      });
      const guestId = guestRes.data?.data?.id || guestRes.data?.id;

      // 2. Create Reservation
      const resPayload = {
        guest_id: guestId,
        booking_channel_id: parseInt(channelId, 10),
        unit_id: parseInt(unitId, 10),
        check_in_date: checkInDate,
        check_out_date: checkOutDate,
        nightly_rate: isHouseUse ? 0 : nightlyRate,
      };

      const res = await api.post("/reservations", resPayload);
      const newReservation = res.data?.data || res.data;

      setSuccess(true);
      setTimeout(() => {
        router.push(`/reservasi/${newReservation.id}`);
      }, 1000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Gagal menyimpan reservasi. Periksa ketersediaan unit untuk tanggal yang dipilih."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Kembali"
          onClick={() => router.back()}
          className="rounded-full"
        >
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Buat Reservasi Baru
          </h1>
          <p className="text-sm text-slate-500">
            Pendaftaran reservasi kamar atau bed dormitory Backpacker Kawah Ijen.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 p-4 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>Reservasi berhasil disimpan! Mengarahkan ke halaman detail...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Form fields */}
        <div className="md:col-span-2 space-y-6">
          {/* Section 1: Guest Data */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-800">
                <User className="w-4 h-4 text-indigo-600" />
                <span>1. Data Tamu</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="guestName">Nama Lengkap Tamu *</Label>
                  <Input
                    id="guestName"
                    required
                    placeholder="Contoh: Sarah Connor"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="guestGender">Jenis Kelamin *</Label>
                  <select
                    id="guestGender"
                    className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={guestGender}
                    onChange={(e) => setGuestGender(e.target.value)}
                  >
                    <option value="FEMALE">Perempuan (Female)</option>
                    <option value="MALE">Laki-laki (Male)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="guestPhone">No. WhatsApp / HP</Label>
                  <Input
                    id="guestPhone"
                    placeholder="Contoh: 08123456789"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="identityType">Tipe Identitas</Label>
                  <select
                    id="identityType"
                    className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={identityType}
                    onChange={(e) => setIdentityType(e.target.value)}
                  >
                    <option value="KTP">KTP</option>
                    <option value="PASSPORT">Passport</option>
                    <option value="SIM">SIM</option>
                    <option value="OTHER">Lainnya</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="identityNumber">No. Identitas</Label>
                  <Input
                    id="identityNumber"
                    placeholder="Nomor KTP / Passport"
                    value={identityNumber}
                    onChange={(e) => setIdentityNumber(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Room & Channel */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-800">
                <BedDouble className="w-4 h-4 text-indigo-600" />
                <span>2. Detail Kamar & Tanggal</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="unitId">Pilih Kamar / Bed (14 Unit Aktif) *</Label>
                  <select
                    id="unitId"
                    className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={unitId}
                    onChange={(e) => setUnitId(e.target.value)}
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.unit_name} — {u.room_type_label} ({u.gender_policy})
                      </option>
                    ))}
                  </select>
                </div>

                {genderMismatch && (
                  <div className="sm:col-span-2 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>
                      Peringatan Aturan Dorm: Kamar ini khusus{" "}
                      {selectedUnit.gender_policy === "FEMALE_ONLY" ? "Wanita" : "Pria"}. Tamu
                      harus berjenis kelamin sama.
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="checkInDate">Tanggal Check-In *</Label>
                  <Input
                    id="checkInDate"
                    type="date"
                    required
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="checkOutDate">Tanggal Check-Out *</Label>
                  <Input
                    id="checkOutDate"
                    type="date"
                    required
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="channelId">Saluran Pemesanan *</Label>
                  <select
                    id="channelId"
                    className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={channelId}
                    onChange={(e) => setChannelId(e.target.value)}
                  >
                    {channels.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.channel_type} - {c.default_fee_percentage}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="nightlyRate">Tarif Per Malam (Rp) *</Label>
                  <Input
                    id="nightlyRate"
                    type="number"
                    disabled={isHouseUse}
                    value={isHouseUse ? 0 : nightlyRate}
                    onChange={(e) => setNightlyRate(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pricing Summary Side Card */}
        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm sticky top-24">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-800">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>Rincian Tagihan</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-500">
                  <span>Durasi Menginap</span>
                  <span className="font-semibold text-slate-800">{nights} Malam</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Tarif / Malam</span>
                  <span className="font-semibold text-slate-800">
                    {formatRupiah(isHouseUse ? 0 : nightlyRate)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Komisi OTA ({feePercentage}%)</span>
                  <span className="font-semibold text-rose-600">
                    - {formatRupiah(otaFeeAmount)}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-1">
                <div className="flex justify-between text-base font-bold text-slate-900">
                  <span>Total Tagihan:</span>
                  <span className="text-indigo-600">{formatRupiah(grossRoomAmount)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Estimasi Laba Bersih:</span>
                  <span className="font-medium text-emerald-700">
                    {formatRupiah(netRevenueAmount)}
                  </span>
                </div>
              </div>

              {isHouseUse && (
                <div className="p-2.5 bg-purple-50 text-purple-700 rounded-lg text-xs font-medium">
                  Saluran House Use: Tagihan otomatis disetel ke Rp 0.
                </div>
              )}

              <Button
                type="submit"
                disabled={loading || genderMismatch}
                className="w-full bg-indigo-600 hover:bg-indigo-700 h-11 text-sm font-semibold mt-4"
              >
                {loading ? "Menyimpan..." : "Simpan & Konfirmasi Reservasi"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
