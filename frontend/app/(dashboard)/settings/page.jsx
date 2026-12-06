"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { formatRupiah } from "@/components/common/currency-format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  SlidersHorizontal,
  BedDouble,
  Percent,
  Clock,
  Save,
  CheckCircle2,
  AlertCircle,
  Building,
  RefreshCw,
  Lock,
  Sparkles
} from "lucide-react";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [settings, setSettings] = useState({
    ECI_30: "30",
    ECI_50: "50",
    LCO_30: "30",
    LCO_50: "50",
    STANDARD_CHECK_IN: "14:00",
    STANDARD_CHECK_OUT: "12:00",
  });

  const [units, setUnits] = useState([]);
  const [channels, setChannels] = useState([]);

  // Fetch all settings data
  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get("/v1/settings");
      if (res.data?.success) {
        const data = res.data.data;
        if (data.settings) {
          setSettings((prev) => ({ ...prev, ...data.settings }));
        }
        if (data.units) {
          // Sort units: Private rooms first, then Dorms
          setUnits(data.units);
        }
        if (data.channels) {
          setChannels(data.channels);
        }
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
      setMessage({ type: "error", text: "Gagal memuat pengaturan sistem." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Save General / Time Settings
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setMessage({ type: "", text: "" });
      const res = await api.put("/v1/settings", settings);
      if (res.data?.success) {
        setMessage({ type: "success", text: "Pengaturan kebijakan waktu & sistem berhasil disimpan!" });
      }
    } catch (err) {
      console.error("Save error:", err);
      setMessage({ type: "error", text: "Gagal menyimpan pengaturan: " + (err.response?.data?.message || err.message) });
    } finally {
      setSaving(false);
    }
  };

  // Update Unit Price or Status
  const handleUpdateUnit = async (unitId, updates) => {
    try {
      setMessage({ type: "", text: "" });
      const res = await api.put(`/v1/settings/units/${unitId}`, updates);
      if (res.data?.success) {
        setUnits((prev) =>
          prev.map((u) => (u.id === unitId ? { ...u, ...res.data.data } : u))
        );
        setMessage({ type: "success", text: `Unit ${res.data.data?.unit_code} berhasil diperbarui!` });
      }
    } catch (err) {
      console.error("Update unit error:", err);
      setMessage({ type: "error", text: "Gagal update unit: " + (err.response?.data?.message || err.message) });
    }
  };

  // Update Channel Fee
  const handleUpdateChannel = async (channelId, fee) => {
    try {
      setMessage({ type: "", text: "" });
      const res = await api.put(`/v1/settings/channels/${channelId}`, {
        default_fee_percentage: parseFloat(fee),
      });
      if (res.data?.success) {
        setChannels((prev) =>
          prev.map((c) => (c.id === channelId ? { ...c, default_fee_percentage: fee } : c))
        );
        setMessage({ type: "success", text: `Komisi channel ${res.data.data?.name} berhasil diubah ke ${fee}%!` });
      }
    } catch (err) {
      console.error("Update channel error:", err);
      setMessage({ type: "error", text: "Gagal update komisi: " + (err.response?.data?.message || err.message) });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin mb-3 text-indigo-600" />
        <p className="text-sm">Memuat pengaturan konfigurasi sistem BKIHD...</p>
      </div>
    );
  }

  // Filter units into Private Rooms and Dorm Beds (exclude parent dorm rooms from direct price editing)
  const sellableUnits = units.filter((u) => u.unit_category === "PRIVATE_ROOM" || u.unit_category === "DORM_BED");

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <SlidersHorizontal className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Pengaturan Sistem & Variabel Bisnis
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Konfigurasi tarif kamar dasar, komisi saluran pemesanan OTA, dan persentase denda waktu operasional.
          </p>
        </div>
        <Button
          onClick={loadData}
          variant="outline"
          size="sm"
          className="gap-2 text-slate-600 self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Muat Ulang</span>
        </Button>
      </div>

      {/* Alert Notification */}
      {message.text && (
        <div
          className={`p-4 rounded-xl flex items-center gap-3 text-sm transition-all ${
            message.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          )}
          <span className="font-medium">{message.text}</span>
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="units" className="space-y-6">
        <TabsList className="bg-slate-100 p-1 border border-slate-200 rounded-xl grid grid-cols-3 max-w-xl">
          <TabsTrigger value="units" className="gap-2 data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm rounded-lg text-xs sm:text-sm font-medium">
            <BedDouble className="w-4 h-4" />
            <span>Tarif & Status Kamar</span>
          </TabsTrigger>
          <TabsTrigger value="channels" className="gap-2 data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm rounded-lg text-xs sm:text-sm font-medium">
            <Percent className="w-4 h-4" />
            <span>Komisi OTA</span>
          </TabsTrigger>
          <TabsTrigger value="time" className="gap-2 data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm rounded-lg text-xs sm:text-sm font-medium">
            <Clock className="w-4 h-4" />
            <span>Denda Waktu (ECI/LCO)</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Units & Pricing */}
        <TabsContent value="units" className="space-y-4">
          <Card className="border-slate-200 shadow-sm overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">
                    Master Tarif Dasar & Status 14 Unit
                  </CardTitle>
                  <CardDescription>
                    Perubahan harga di sini akan menjadi tarif dasar otomatis untuk reservasi baru. Status kamar dapat diubah kapan saja.
                  </CardDescription>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-100 text-indigo-700 rounded-full">
                  Total 14 Unit Harian
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3.5">Kode Unit</th>
                      <th className="px-5 py-3.5">Nama & Tipe</th>
                      <th className="px-5 py-3.5">Kategori / Gender</th>
                      <th className="px-5 py-3.5">Tarif Dasar (IDR)</th>
                      <th className="px-5 py-3.5">Status Unit</th>
                      <th className="px-5 py-3.5 text-right">Aksi Simpan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sellableUnits.map((u) => (
                      <UnitRow
                        key={u.id}
                        unit={u}
                        onSave={(updates) => handleUpdateUnit(u.id, updates)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: OTA Fee Channels */}
        <TabsContent value="channels" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {channels.map((ch) => {
              const isDirect = ch.channel_type !== "OTA";
              return (
                <Card
                  key={ch.id}
                  className={`border transition-all ${
                    isDirect ? "bg-slate-50/60 border-slate-200" : "bg-white border-slate-200 shadow-sm"
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className={`w-3 h-3 rounded-full ${isDirect ? "bg-emerald-500" : "bg-indigo-600"}`} />
                        <CardTitle className="text-base font-bold text-slate-900">
                          {ch.name}
                        </CardTitle>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          isDirect
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-indigo-100 text-indigo-700"
                        }`}
                      >
                        {ch.channel_type}
                      </span>
                    </div>
                    <CardDescription className="text-xs">
                      {isDirect
                        ? "Saluran reservasi langsung Front Desk atau WhatsApp. Terkunci 0% komisi."
                        : `Potongan komisi otomatis untuk reservasi dari Online Travel Agent (${ch.name}).`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChannelFeeEditor
                      channel={ch}
                      isDirect={isDirect}
                      onSave={(val) => handleUpdateChannel(ch.id, val)}
                    />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* TAB 3: Time Rules (ECI & LCO) */}
        <TabsContent value="time" className="space-y-4">
          <form onSubmit={handleSaveSettings}>
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                <CardTitle className="text-base font-bold text-slate-900">
                  Aturan Denda Waktu & Kebijakan Check-In / Check-Out
                </CardTitle>
                <CardDescription>
                  Denda waktu dihitung secara dinamis dari persentase tarif malam yang berlaku di reservasi terkait.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Early Check-In Card */}
                  <div className="p-5 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-4">
                    <div className="flex items-center gap-2 text-indigo-900 font-semibold">
                      <Clock className="w-5 h-5 text-indigo-600" />
                      <h3>Early Check-In (ECI)</h3>
                    </div>
                    <p className="text-xs text-slate-600">
                      Dihitung dari persentase tarif menginap malam pertama (*first night rate*).
                    </p>

                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-medium text-slate-700 block mb-1">
                          ECI Tier 1 (Sebelum jam 12:00 siang)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={settings.ECI_30}
                            onChange={(e) => setSettings({ ...settings, ECI_30: e.target.value })}
                            className="w-24 px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                          <span className="text-sm font-semibold text-slate-500">% dari tarif malam pertama</span>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-medium text-slate-700 block mb-1">
                          ECI Tier 2 (Pagi dini hari / Subuh)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={settings.ECI_50}
                            onChange={(e) => setSettings({ ...settings, ECI_50: e.target.value })}
                            className="w-24 px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                          <span className="text-sm font-semibold text-slate-500">% dari tarif malam pertama</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Late Check-Out Card */}
                  <div className="p-5 rounded-2xl bg-amber-50/50 border border-amber-100 space-y-4">
                    <div className="flex items-center gap-2 text-amber-900 font-semibold">
                      <Clock className="w-5 h-5 text-amber-600" />
                      <h3>Late Check-Out (LCO)</h3>
                    </div>
                    <p className="text-xs text-slate-600">
                      Dihitung dari persentase tarif menginap malam terakhir (*last night rate*).
                    </p>

                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-medium text-slate-700 block mb-1">
                          LCO Tier 1 (Hingga jam 15:00 sore)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={settings.LCO_30}
                            onChange={(e) => setSettings({ ...settings, LCO_30: e.target.value })}
                            className="w-24 px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                          <span className="text-sm font-semibold text-slate-500">% dari tarif malam terakhir</span>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-medium text-slate-700 block mb-1">
                          LCO Tier 2 (Lewat jam 15:00 hingga malam)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={settings.LCO_50}
                            onChange={(e) => setSettings({ ...settings, LCO_50: e.target.value })}
                            className="w-24 px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                          <span className="text-sm font-semibold text-slate-500">% dari tarif malam terakhir</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Standard Hours */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Waktu Standar Check-In
                    </label>
                    <input
                      type="time"
                      value={settings.STANDARD_CHECK_IN}
                      onChange={(e) => setSettings({ ...settings, STANDARD_CHECK_IN: e.target.value })}
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Default 14:00 WIB</p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Waktu Standar Check-Out
                    </label>
                    <input
                      type="time"
                      value={settings.STANDARD_CHECK_OUT}
                      onChange={(e) => setSettings({ ...settings, STANDARD_CHECK_OUT: e.target.value })}
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Default 12:00 WIB</p>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={saving}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2 font-medium px-6 py-2.5 rounded-xl shadow-sm"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? "Menyimpan..." : "Simpan Aturan Denda Waktu"}</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Sub-component for individual Unit row in Tab 1
function UnitRow({ unit, onSave }) {
  const [price, setPrice] = useState(unit.base_price || 0);
  const [status, setStatus] = useState(unit.status || "AVAILABLE");
  const [hasChanged, setHasChanged] = useState(false);

  const handlePriceChange = (e) => {
    setPrice(e.target.value);
    setHasChanged(true);
  };

  const handleStatusChange = (e) => {
    setStatus(e.target.value);
    setHasChanged(true);
  };

  const handleSave = () => {
    onSave({ base_price: parseFloat(price), status });
    setHasChanged(false);
  };

  const isDorm = unit.unit_category === "DORM_BED";

  return (
    <tr className="hover:bg-slate-50/80 transition-colors">
      <td className="px-5 py-4 font-mono font-bold text-slate-900">
        <span className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded-md border border-slate-200">
          {unit.unit_code}
        </span>
      </td>
      <td className="px-5 py-4">
        <p className="font-semibold text-slate-800">{unit.unit_name}</p>
        <p className="text-xs text-slate-600">{unit.room_type_label || (isDorm ? "Dormitory Bed" : "Private Room")}</p>
      </td>
      <td className="px-5 py-4">
        {isDorm ? (
          <span
            className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full ${
              unit.gender_policy === "FEMALE_ONLY"
                ? "bg-pink-100 text-pink-700"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            {unit.gender_policy === "FEMALE_ONLY" ? "Female Only" : "Male Only"}
          </span>
        ) : (
          <span className="inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
            Private Room (Mixed)
          </span>
        )}
      </td>
      <td className="px-5 py-4">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-600">Rp</span>
          <input
            type="number"
            step="5000"
            value={price}
            onChange={handlePriceChange}
            className="w-32 px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>
      </td>
      <td className="px-5 py-4">
        <select
          value={status}
          onChange={handleStatusChange}
          className={`text-xs font-semibold px-3 py-1.5 rounded-lg border focus:outline-none ${
            status === "AVAILABLE"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : status === "MAINTENANCE"
              ? "bg-amber-50 text-amber-700 border-amber-200"
              : "bg-red-50 text-red-700 border-red-200"
          }`}
        >
          <option value="AVAILABLE">Tersedia (Available)</option>
          <option value="MAINTENANCE">Maintenance</option>
          <option value="CLOSED">Ditutup (Closed)</option>
        </select>
      </td>
      <td className="px-5 py-4 text-right">
        <Button
          onClick={handleSave}
          disabled={!hasChanged}
          size="sm"
          className={`gap-1.5 rounded-lg text-xs font-medium transition-all ${
            hasChanged
              ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
              : "bg-slate-100 text-slate-400 cursor-not-allowed"
          }`}
        >
          <Save className="w-3.5 h-3.5" />
          <span>Simpan</span>
        </Button>
      </td>
    </tr>
  );
}

// Sub-component for Channel fee in Tab 2
function ChannelFeeEditor({ channel, isDirect, onSave }) {
  const [fee, setFee] = useState(channel.default_fee_percentage || 0);
  const [isEditing, setIsEditing] = useState(false);

  const handleSave = () => {
    onSave(fee);
    setIsEditing(false);
  };

  if (isDirect) {
    return (
      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-100 text-slate-500 text-xs">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-slate-400" />
          <span className="font-medium">Komisi: 0.00% (Direct)</span>
        </div>
        <span className="text-[11px] text-slate-600">Tidak ada potongan</span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-indigo-50/50 border border-indigo-100">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-700">Persentase Komisi:</span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            step="0.5"
            min="0"
            max="50"
            value={fee}
            onChange={(e) => {
              setFee(e.target.value);
              setIsEditing(true);
            }}
            className="w-20 px-2 py-1 border border-slate-300 rounded-lg text-sm font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
          <span className="text-sm font-semibold text-slate-600">%</span>
        </div>
      </div>
      <Button
        onClick={handleSave}
        disabled={!isEditing}
        size="sm"
        className={`gap-1 rounded-lg text-xs ${
          isEditing
            ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
            : "bg-slate-200 text-slate-400 cursor-not-allowed"
        }`}
      >
        <Save className="w-3.5 h-3.5" />
        <span>Update</span>
      </Button>
    </div>
  );
}
