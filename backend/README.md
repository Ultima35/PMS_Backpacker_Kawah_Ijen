# PMS Backpacker Kawah Ijen Homestay & Dormitory (BKIHD) - Backend API

Backend RESTful API untuk Property Management System (PMS) BKIHD menggunakan Node.js, Express.js, Sequelize ORM, dan MySQL.

## Fitur Utama

- **Autentikasi & Otorisasi:** JSON Web Token (JWT) dengan Role-Based Access Control (`ADMIN` dan `STAFF`).
- **14 Unit Kamar Aktif:**
  - Dorm 101 (Female Only, 4 Beds)
  - Dorm 102 (Male Only, 4 Beds)
  - Kamar 103 (Private Twin AC)
  - Kamar 104 (Private Standard)
  - Kamar 201 balcony, 202, 203, 204 (Private Basic Fan)
  - *(Kamar 105 ditiadakan sesuai spesifikasi)*
- **6 Saluran Reservasi (Booking Channels):**
  - Traveloka, Booking.com, Tiket.com (OTA dengan komisi otomatis)
  - WhatsApp, Walk-In (Direct, 0% Fee)
  - House Use (Rp 0)
- **Logika Bisnis Khusus:**
  - Validasi Gender untuk pemesanan Dormitory Bed
  - Early Check-In (ECI 30%/50%) & Late Check-Out (LCO 30%/50%)
  - Pindah Kamar (Room Move / Upgrade) dengan nomor invoice tunggal
  - Pembatalan & Refund (Pencatatan cash-out pada kas harian)
  - Kasir & Pembatasan Hapus Nota Lunas bagi Staff
  - Tape Chart Availability Matrix
  - Laporan Keuangan (Kas Harian, Revenue & Komisi OTA, Okupansi)

## Prasyarat

- Node.js (v18+)
- MySQL Server (v8.0+ atau MariaDB 10.4+)

## Panduan Instalasi & Menjalankan

1. Masuk ke direktori `backend`:
   ```bash
   cd backend
   ```

2. Instal dependensi:
   ```bash
   npm install
   ```

3. Konfigurasi file `.env`:
   Salin `.env.example` menjadi `.env` lalu sesuaikan dengan konfigurasi MySQL lokal Anda:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASS=
   DB_NAME=pms_bkihd
   JWT_SECRET=rahasia_super_secure_jwt_key_bkihd_2026
   PORT=5000
   ```

4. Buat database di MySQL:
   ```sql
   CREATE DATABASE pms_bkihd;
   ```

5. Jalankan backend:
   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm start
   ```

   Database tables dan data awal (admin, staff, booking channels, units) akan otomatis terisi saat pertama kali server dijalankan.

## Akun Default

- **Admin:** `username`: `admin` | `password`: `admin123` (Akses Penuh + Laba Bersih)
- **Staff:** `username`: `staff` | `password`: `staff123` (Operasional Harian)

## Daftar Endpoint API

- `POST /api/auth/login`
- `GET, POST, PUT /api/users` (ADMIN only)
- `GET /api/units` (Daftar 14 unit + relasi bed)
- `GET /api/booking-channels`
- `GET, POST, PUT /api/guests`
- `GET, POST /api/reservations`
- `GET /api/reservations/:id`
- `PATCH /api/reservations/:id/check-in`
- `PATCH /api/reservations/:id/check-out`
- `PATCH /api/reservations/:id/cancel`
- `POST /api/reservations/:id/room-move`
- `POST /api/reservations/:id/penalty`
- `GET, POST, DELETE /api/transactions`
- `GET /api/availability?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD`
- `GET /api/reports/daily-cash?date=YYYY-MM-DD`
- `GET /api/reports/revenue?start_date=...&end_date=...` (ADMIN only)
- `GET /api/reports/occupancy?start_date=...&end_date=...`
