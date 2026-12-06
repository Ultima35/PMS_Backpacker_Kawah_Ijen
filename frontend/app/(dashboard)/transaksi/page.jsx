"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { TRANSACTION_TYPE_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/utils";
import { formatRupiah } from "@/components/common/currency-format";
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
import {
  Receipt,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";

export default function TransactionsPage() {
  const { isAdmin } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [typeFilter, setTypeFilter] = useState("ALL");

  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({
    transaction_type: "OPERATIONAL_EXPENSE",
    amount: "",
    cash_flow_direction: "CASH_OUT",
    payment_method: "CASH",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchTransactions = async () => {
    try {
      const res = await api.get(`/transactions?date=${selectedDate}`);
      const tData = res.data?.data || res.data || [];
      setTransactions(Array.isArray(tData) ? tData : []);
    } catch (err) {
      console.error("Failed to load transactions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [selectedDate]);

  const handleCreateTransaction = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    // Determine direction
    let dir = form.cash_flow_direction;
    if (["PAYMENT", "ADD_ON", "PENALTY"].includes(form.transaction_type)) {
      dir = "CASH_IN";
    } else {
      dir = "CASH_OUT";
    }

    try {
      await api.post("/transactions", {
        ...form,
        cash_flow_direction: dir,
        amount: parseFloat(form.amount),
      });
      setIsOpen(false);
      setMessage("Transaksi berhasil dicatat ke jurnal kasir.");
      setForm({
        transaction_type: "OPERATIONAL_EXPENSE",
        amount: "",
        cash_flow_direction: "CASH_OUT",
        payment_method: "CASH",
        notes: "",
      });
      fetchTransactions();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal mencatat transaksi.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) {
      alert("Hanya Admin/Manager yang memiliki wewenang menghapus nota kasir.");
      return;
    }
    if (!confirm("Peringatan: Yakin ingin menghapus catatan transaksi ini?")) return;

    try {
      await api.delete(`/transactions/${id}`);
      setMessage("Transaksi berhasil dihapus.");
      fetchTransactions();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menghapus transaksi.");
    }
  };

  const filteredTransactions = transactions.filter((t) => {
    if (typeFilter === "ALL") return true;
    return t.transaction_type === typeFilter;
  });

  // Totals
  const totalIn = filteredTransactions
    .filter((t) => t.cash_flow_direction === "CASH_IN")
    .reduce((acc, t) => acc + parseFloat(t.amount || 0), 0);

  const totalOut = filteredTransactions
    .filter((t) => t.cash_flow_direction === "CASH_OUT")
    .reduce((acc, t) => acc + parseFloat(t.amount || 0), 0);

  const netBalance = totalIn - totalOut;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Kasir & Jurnal Transaksi
          </h1>
          <p className="text-sm text-slate-500">
            Pencatatan kas masuk, pengeluaran operasional, refund, dan transaksi kasir.
          </p>
        </div>
        <Button
          onClick={() => setIsOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pengeluaran / Transaksi</span>
        </Button>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 text-rose-800 text-xs font-semibold rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Cards for Selected Date */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-slate-200">
          <CardContent className="pt-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Kas Masuk (In)</p>
              <p className="text-xl font-bold text-emerald-700 mt-1">
                + {formatRupiah(totalIn)}
              </p>
            </div>
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="pt-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Kas Keluar (Out)</p>
              <p className="text-xl font-bold text-rose-600 mt-1">
                - {formatRupiah(totalOut)}
              </p>
            </div>
            <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="pt-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Saldo Bersih Hari Ini</p>
              <p className={`text-xl font-bold mt-1 ${netBalance >= 0 ? "text-slate-900" : "text-rose-600"}`}>
                {formatRupiah(netBalance)}
              </p>
            </div>
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
              <Receipt className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls & Filter */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Label htmlFor="transaction-date" className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Pilih Tanggal:
            </Label>
            <Input
              id="transaction-date"
              name="date"
              aria-label="Pilih tanggal transaksi"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="h-9 w-auto text-xs"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Label htmlFor="transaction-type-filter" className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Tipe Transaksi:
            </Label>
            <select
              id="transaction-type-filter"
              name="type"
              aria-label="Filter tipe transaksi"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 px-3 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Semua Tipe</option>
              <option value="PAYMENT">Payment (Tamu)</option>
              <option value="REFUND">Refund</option>
              <option value="OPERATIONAL_EXPENSE">Biaya Operasional</option>
              <option value="ADD_ON">Add-On (Layanan)</option>
              <option value="PENALTY">Denda (ECI/LCO)</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              Memuat data transaksi...
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-700">Tidak ada transaksi pada tanggal ini</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Waktu</th>
                    <th className="px-5 py-3 font-semibold">Tipe</th>
                    <th className="px-5 py-3 font-semibold">Kode Reservasi</th>
                    <th className="px-5 py-3 font-semibold">Metode</th>
                    <th className="px-5 py-3 font-semibold">Catatan</th>
                    <th className="px-5 py-3 font-semibold text-right">Jumlah</th>
                    {isAdmin && <th className="px-5 py-3 text-right font-semibold">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3 text-xs text-slate-600 font-mono">
                        {new Date(t.created_at).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-xs font-semibold text-slate-800">
                          {TRANSACTION_TYPE_LABELS[t.transaction_type] || t.transaction_type}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-mono font-bold text-xs text-indigo-600">
                        {t.reservation?.booking_code || "-"}
                      </td>
                      <td className="px-5 py-3">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium">
                          {PAYMENT_METHOD_LABELS[t.payment_method] || t.payment_method}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">{t.notes || "-"}</td>
                      <td
                        className={`px-5 py-3 text-right font-bold text-sm ${
                          t.cash_flow_direction === "CASH_IN"
                            ? "text-emerald-700"
                            : "text-rose-600"
                        }`}
                      >
                        {t.cash_flow_direction === "CASH_IN" ? "+" : "-"} {formatRupiah(t.amount)}
                      </td>
                      {isAdmin && (
                        <td className="px-5 py-3 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(t.id)}
                            className="h-8 w-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Manual Expense / Transaction Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Tambah Pengeluaran / Transaksi Kas
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateTransaction} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="t_type">Tipe Transaksi *</Label>
              <select
                id="t_type"
                className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800"
                value={form.transaction_type}
                onChange={(e) => setForm({ ...form, transaction_type: e.target.value })}
              >
                <option value="OPERATIONAL_EXPENSE">Pengeluaran Operasional (Kas Keluar)</option>
                <option value="ADD_ON">Penjualan Tambahan / Add-On (Kas Masuk)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="t_amount">Nominal (Rp) *</Label>
              <Input
                id="t_amount"
                type="number"
                required
                placeholder="Contoh: 50000"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="t_method">Metode Pembayaran *</Label>
              <select
                id="t_method"
                className="w-full h-10 px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-800"
                value={form.payment_method}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              >
                <option value="CASH">Cash (Tunai)</option>
                <option value="TRANSFER">Transfer</option>
                <option value="QRIS">QRIS</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="t_notes">Keterangan / Deskripsi *</Label>
              <Input
                id="t_notes"
                required
                placeholder="Contoh: Beli sabun cuci, isi ulang gas LPG, laundry"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <DialogFooter className="pt-3">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700">
                {saving ? "Menyimpan..." : "Simpan Transaksi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
