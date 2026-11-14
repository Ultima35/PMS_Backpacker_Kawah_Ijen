# PMS Backpacker Kawah Ijen Homestay & Dormitory (BKIHD) - Frontend

Frontend web application untuk Property Management System (PMS) BKIHD dibangun dengan Next.js 14 (App Router), Tailwind CSS, dan shadcn/ui.

## Fitur Utama

- **Mobile-First & Responsive:** Antarmuka responsif di Mobile (HP), Tablet, dan Desktop.
- **Tape Chart (Gantt View):**
  - Horizontal scrolling mulus di perangkat mobile.
  - Sumbu Y: 14 unit aktif (Dormitory beds & Private rooms, tanpa kamar 105).
  - Sumbu X: Tanggal (14 hari).
  - Indikator warna: Tersedia (Hijau), Reserved (Biru), Checked In (Hijau Tua), House Use (Ungu), Maintenance (Abu-abu).
  - Interaksi tap/klik untuk melihat rincian pemesanan atau reservasi instan.
- **Form Mobile dengan Bottom Drawer / Sheet:**
  - Form Check-In / Check-Out
  - Form Pindah Kamar (Room Move / Upgrade) dengan invoice tunggal
  - Form Early Check-In (ECI 30%/50%) & Late Check-Out (LCO 30%/50%)
- **Validasi Gender Dormitory:**
  - Dorm 101 khusus Wanita (Female-only)
  - Dorm 102 khusus Pria (Male-only)
- **Modul Kasir & Transaksi:**
  - Pencatatan pembayaran tamu (Cash, Transfer, QRIS, OTA VCC)
  - Pencatatan pengeluaran operasional
  - Pencatatan pengembalian dana (Refund) yang otomatis dicatat sebagai `CASH_OUT`
  - Proteksi RBAC: Staff tidak dapat menghapus nota lunas
- **Laporan & Analitik Keuangan:**
  - Kas Harian (Front Desk & Admin)
  - Laporan Pendapatan & Komisi OTA (Khusus Admin)
  - Tingkat Okupansi Kamar
- **Manajemen Pengguna (Admin):** Tambah akun staf, toggle aktif/nonaktif.

## Prasyarat

- Node.js (v18+)
- Backend Express.js sudah berjalan pada `http://localhost:5000`

## Panduan Instalasi & Menjalankan

1. Masuk ke direktori `frontend`:
   ```bash
   cd frontend
   ```

2. Instal dependensi:
   ```bash
   npm install
   ```

3. Konfigurasi Environment:
   File `.env.local` sudah disiapkan dengan:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000/api
   ```

4. Jalankan server development:
   ```bash
   npm run dev
   ```

5. Buka di browser:
   Akses `http://localhost:3000`

## Akun Login Default

- **Admin:** `admin` / `admin123`
- **Staff:** `staff` / `staff123`
