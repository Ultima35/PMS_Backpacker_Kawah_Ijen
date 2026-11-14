"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Users, Search, Plus, Phone, AlertCircle, Edit } from "lucide-react";

export default function GuestsPage() {
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [isOpen, setIsOpen] = useState(false);
  const [editGuest, setEditGuest] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    gender: "FEMALE",
    phone_whatsapp: "",
    identity_type: "KTP",
    identity_number: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchGuests = async () => {
    try {
      const res = await api.get(`/guests${search ? `?search=${search}` : ""}`);
      const gData = res.data?.data || res.data || [];
      setGuests(Array.isArray(gData) ? gData : []);
    } catch (err) {
      console.error("Failed to load guests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuests();
  }, [search]);

  const handleOpenModal = (guest = null) => {
    if (guest) {
      setEditGuest(guest);
      setForm({
        full_name: guest.full_name || "",
        gender: guest.gender || "FEMALE",
        phone_whatsapp: guest.phone_whatsapp || "",
        identity_type: guest.identity_type || "KTP",
        identity_number: guest.identity_number || "",
      });
    } else {
      setEditGuest(null);
      setForm({
        full_name: "",
        gender: "FEMALE",
        phone_whatsapp: "",
        identity_type: "KTP",
        identity_number: "",
      });
    }
    setError("");
    setIsOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editGuest) {
        await api.put(`/guests/${editGuest.id}`, form);
      } else {
        await api.post("/guests", form);
      }
      setIsOpen(false);
      fetchGuests();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menyimpan data tamu.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Database Tamu
          </h1>
          <p className="text-sm text-slate-500">
            Data identitas tamu dan kontak WhatsApp Backpacker Kawah Ijen.
          </p>
        </div>
        <Button
          onClick={() => handleOpenModal()}
          className="bg-indigo-600 hover:bg-indigo-700 gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Tamu Baru</span>
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Cari nama tamu, nomor telepon atau identitas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 text-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* Guest Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              Memuat data tamu...
            </div>
          ) : guests.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-700">Belum ada data tamu</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Nama Lengkap</th>
                    <th className="px-6 py-3 font-semibold">Gender</th>
                    <th className="px-6 py-3 font-semibold">WhatsApp / Telepon</th>
                    <th className="px-6 py-3 font-semibold">Identitas</th>
                    <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {guests.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        {g.full_name}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <span
                          className={`px-2 py-0.5 rounded font-medium ${
                            g.gender === "FEMALE"
                              ? "bg-pink-100 text-pink-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {g.gender === "FEMALE" ? "Perempuan" : "Laki-laki"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-slate-700">
                        {g.phone_whatsapp ? (
                          <a
                            href={`https://wa.me/${g.phone_whatsapp.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-emerald-600 hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{g.phone_whatsapp}</span>
                          </a>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {g.identity_type}: <span className="font-mono">{g.identity_number || "-"}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenModal(g)}
                          className="h-8 gap-1 text-slate-600 hover:text-indigo-600"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Guest Modal */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              {editGuest ? "Edit Data Tamu" : "Tambah Tamu Baru"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 py-2">
            {error && (
              <div className="p-3 bg-rose-50 text-rose-700 rounded-lg text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="m_name">Nama Lengkap *</Label>
              <Input
                id="m_name"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m_gender">Jenis Kelamin *</Label>
              <select
                id="m_gender"
                className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="FEMALE">Perempuan (Female)</option>
                <option value="MALE">Laki-laki (Male)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m_phone">No. WhatsApp / HP</Label>
              <Input
                id="m_phone"
                value={form.phone_whatsapp}
                onChange={(e) => setForm({ ...form, phone_whatsapp: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="m_type">Tipe Identitas</Label>
                <select
                  id="m_type"
                  className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800"
                  value={form.identity_type}
                  onChange={(e) => setForm({ ...form, identity_type: e.target.value })}
                >
                  <option value="KTP">KTP</option>
                  <option value="PASSPORT">Passport</option>
                  <option value="SIM">SIM</option>
                  <option value="OTHER">Lainnya</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="m_number">No. Identitas</Label>
                <Input
                  id="m_number"
                  value={form.identity_number}
                  onChange={(e) => setForm({ ...form, identity_number: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter className="pt-3">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700">
                {saving ? "Menyimpan..." : "Simpan Data"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
