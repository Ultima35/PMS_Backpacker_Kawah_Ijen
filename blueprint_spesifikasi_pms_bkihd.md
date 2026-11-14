# MASTER BLUEPRINT: Property Management System (PMS) 
**Properti:** Backpacker Kawah Ijen Homestay & Dormitory (BKIHD)
**Tech Stack:** Next.js (Frontend), Express.js (Backend API), MySQL (Database)

> **Instruksi untuk AI Agent / Developer (Antigravity):**
> Dokumen ini adalah spesifikasi teknis (System Requirement & Architecture Blueprint) final. Gunakan seluruh skema database, aturan bisnis, dan panduan UI/UX di bawah ini sebagai acuan utama saat men-generate kode.

---

## 1. Standar Arsitektur UI/UX & Autentikasi
*   **Mobile-First & Responsive:** Antarmuka harus beradaptasi otomatis di layar Mobile (HP), Tablet, dan Desktop. Gunakan Tailwind CSS dan shadcn/ui.
*   **Tape Chart (Gantt View):** Halaman ketersediaan wajib menggunakan *horizontal scroll* yang mulus di perangkat *mobile*. Kolom vertikal untuk unit, baris horizontal untuk tanggal.
*   **Interaksi Form Mobile:** Gunakan komponen `Bottom Drawer` / `Sheet` (meluncur dari bawah) di layar HP untuk form Check-In, Pindah Kamar, atau LCO/ECI agar tidak menggunakan popup modal bertumpuk.
*   **Autentikasi (Backend Only):** Sistem menggunakan **JSON Web Token (JWT)**. Backend API Express.js bertugas memverifikasi `username` dan `password_hash` dari tabel `users`, lalu menerbitkan token. **(Catatan: UI/Frontend form login akan di-handle secara terpisah menggunakan template eksternal, cukup buatkan endpoint API login-nya saja).**

## 2. Role-Based Access Control (RBAC)
Sistem memiliki 2 role otorisasi pada backend:
*   **Admin (Owner/Manager):** Akses penuh (CRUD). Memiliki wewenang melihat laporan keuangan laba/rugi, mengubah manajemen user, dan mengubah master tarif/kamar.
*   **Staff (Front Desk):** Akses operasional harian. Bisa membuat reservasi, menambah layanan, memproses check-in/out, ECI/LCO, dan refund. **DILARANG:** Menghapus (DELETE) nota kasir yang sudah lunas dan melihat laporan laba bersih.

---

## 3. Konfigurasi Unit Kamar & Kapasitas (Total 14 Unit Aktif)
Sistem menggunakan pendekatan hibrida (*Private Room* dan *Bed-Level Assignment*). **Kamar 105 tidak digunakan.**
*   **Dormitory (Wajib Validasi Gender):**
    *   `101` - Female Dormitory Room (4 Bed: 101-Bed-1 s.d. 101-Bed-4).
    *   `102` - Male Dormitory Room (4 Bed: 102-Bed-1 s.d. 102-Bed-4).
*   **Lantai 1 (Kamar Privat):**
    *   `103` - Private Twin AC Room
    *   `104` - Private Standard Room
*   **Lantai 2 (Kamar Privat):**
    *   `201 balcony`, `202`, `203`, `204` - Private Basic Fan Room

## 4. Saluran Pemesanan (Booking Channels)
*(Channel 'Agency' dan 'Hostelworld' ditiadakan)*
1.  `TRAVELOKA` (OTA - Ada perhitungan komisi % Fee)
2.  `BOOKING_COM` (OTA - Ada perhitungan komisi % Fee)
3.  `TIKET_COM` (OTA - Ada perhitungan komisi % Fee)
4.  `WHATSAPP` (Direct - 0% Fee)
5.  `WALK_IN` (Direct - 0% Fee)
6.  `HOUSE_USE` (Internal - Rp 0, untuk kerabat/maintenance)

---

## 5. Logika Transaksi & Aturan Bisnis

### A. Early Check-In (ECI) & Late Check-Out (LCO)
Denda kedatangan awal atau keterlambatan keluar diterapkan sebagai opsi di kasir:
*   **ECI 30% / ECI 50%:** Menambahkan 30% atau 50% dari harga dasar (*Base Rate*) malam pertama.
*   **LCO 30% / LCO 50%:** Menambahkan 30% atau 50% dari harga dasar (*Base Rate*) malam terakhir.
*   Biaya ini masuk ke total tagihan (`penalty_fee`).

### B. Pembatalan (Cancellation) & Refund
*   Jika reservasi dibatalkan, status hari inap di kalender berubah kembali menjadi tersedia (`RELEASED`).
*   Jika tamu sudah membayar DP/Lunas dan berhak *refund*, kasir memasukkan jumlah *refund*.
*   Sistem mencatat transaksi *refund* sebagai pengeluaran kas (`cash_out`) pada hari tersebut agar saldo harian tetap seimbang.

### C. Pindah Kamar (Room Move / Upgrade)
*   **Logika Inti:** Nomor Invoice (`booking_id`) tetap 1 meskipun tamu pindah kamar.
*   Contoh: Tamu di *Dorm 101* (hari 1) pindah ke *Kamar 103* (hari 2 & 3).
*   Sistem mencatat di tabel detail (`reservation_stays`): Tanggal 1 untuk unit ID asrama, dan Tanggal 2 & 3 untuk unit ID privat. Sistem kasir otomatis menjumlahkan total harga yang berbeda tersebut dalam satu tagihan yang sama.

---

## 6. Skema Database Relasional (MySQL)

```sql
-- 1. Master Pengguna & RBAC
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'STAFF') NOT NULL DEFAULT 'STAFF',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Master Saluran Pemesanan
CREATE TABLE booking_channels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    channel_type ENUM('OTA', 'DIRECT', 'INTERNAL') NOT NULL,
    default_fee_percentage DECIMAL(5,2) NOT NULL DEFAULT 0.00
);

-- 3. Master Kamar & Bed
CREATE TABLE units (
    id INT AUTO_INCREMENT PRIMARY KEY,
    unit_code VARCHAR(30) NOT NULL UNIQUE,
    unit_name VARCHAR(100) NOT NULL,
    room_type_label VARCHAR(100) NOT NULL,
    unit_category ENUM('PRIVATE_ROOM', 'DORM_ROOM', 'DORM_BED') NOT NULL,
    gender_policy ENUM('MIXED', 'FEMALE_ONLY', 'MALE_ONLY') NOT NULL DEFAULT 'MIXED',
    parent_unit_id INT NULL,
    status ENUM('AVAILABLE', 'MAINTENANCE', 'CLOSED') NOT NULL DEFAULT 'AVAILABLE',
    FOREIGN KEY (parent_unit_id) REFERENCES units(id) ON DELETE SET NULL
);

-- 4. Data Tamu
CREATE TABLE guests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    gender ENUM('MALE', 'FEMALE') NULL,
    phone_whatsapp VARCHAR(50) NULL,
    identity_type ENUM('KTP', 'PASSPORT', 'SIM', 'OTHER') NOT NULL DEFAULT 'KTP',
    identity_number VARCHAR(100) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Header Reservasi (Invoice Utama)
CREATE TABLE reservations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_code VARCHAR(40) NOT NULL UNIQUE,
    guest_id INT NOT NULL,
    booking_channel_id INT NOT NULL,
    reservation_status ENUM('RESERVED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'HOUSE_USE') NOT NULL DEFAULT 'RESERVED',
    
    -- Penalti ECI & LCO
    early_check_in_fee DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    late_check_out_fee DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    
    -- Finansial
    gross_room_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    ota_fee_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    net_revenue_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    payment_status ENUM('UNPAID', 'PARTIAL_DP', 'PAID', 'REFUNDED') NOT NULL DEFAULT 'UNPAID',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guest_id) REFERENCES guests(id),
    FOREIGN KEY (booking_channel_id) REFERENCES booking_channels(id)
);

-- 6. Detail Menginap Harian (Mendukung Pindah Kamar)
CREATE TABLE reservation_stays (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reservation_id BIGINT NOT NULL,
    unit_id INT NOT NULL, 
    stay_date DATE NOT NULL,
    nightly_rate DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    stay_status ENUM('ACTIVE', 'MOVED_FROM', 'RELEASED_BY_CANCEL') NOT NULL DEFAULT 'ACTIVE',
    FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,
    FOREIGN KEY (unit_id) REFERENCES units(id)
);

-- 7. Jurnal Transaksi (Kasir & Laporan Keuangan)
CREATE TABLE transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reservation_id BIGINT NULL,
    user_id INT NOT NULL,
    transaction_type ENUM('PAYMENT', 'REFUND', 'ADD_ON', 'PENALTY', 'OPERATIONAL_EXPENSE') NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    cash_flow_direction ENUM('CASH_IN', 'CASH_OUT') NOT NULL,
    payment_method ENUM('CASH', 'TRANSFER', 'QRIS', 'OTA_VCC') NOT NULL,
    notes VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reservation_id) REFERENCES reservations(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```