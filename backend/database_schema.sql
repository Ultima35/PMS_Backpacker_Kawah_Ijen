-- ========================================================
-- PROPERTY MANAGEMENT SYSTEM (PMS)
-- Properti: Backpacker Kawah Ijen Homestay & Dormitory (BKIHD)
-- Database Schema & Initial Seed Data
-- ========================================================

USE `pms_bkihd`;

-- Disable Foreign Key checks during table creation
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Master Pengguna & RBAC
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL,
    `username` VARCHAR(50) NOT NULL UNIQUE,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('ADMIN', 'STAFF') NOT NULL DEFAULT 'STAFF',
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Master Saluran Pemesanan
DROP TABLE IF EXISTS `booking_channels`;
CREATE TABLE `booking_channels` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `code` VARCHAR(20) NOT NULL UNIQUE,
    `name` VARCHAR(100) NOT NULL,
    `channel_type` ENUM('OTA', 'DIRECT', 'INTERNAL') NOT NULL,
    `default_fee_percentage` DECIMAL(5,2) NOT NULL DEFAULT 0.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Master Kamar & Bed (14 Unit Aktif, Kamar 105 Tidak Digunakan)
DROP TABLE IF EXISTS `units`;
CREATE TABLE `units` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `unit_code` VARCHAR(30) NOT NULL UNIQUE,
    `unit_name` VARCHAR(100) NOT NULL,
    `room_type_label` VARCHAR(100) NOT NULL,
    `unit_category` ENUM('PRIVATE_ROOM', 'DORM_ROOM', 'DORM_BED') NOT NULL,
    `gender_policy` ENUM('MIXED', 'FEMALE_ONLY', 'MALE_ONLY') NOT NULL DEFAULT 'MIXED',
    `parent_unit_id` INT NULL,
    `status` ENUM('AVAILABLE', 'MAINTENANCE', 'CLOSED') NOT NULL DEFAULT 'AVAILABLE',
    CONSTRAINT `fk_units_parent` FOREIGN KEY (`parent_unit_id`) REFERENCES `units`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Data Tamu
DROP TABLE IF EXISTS `guests`;
CREATE TABLE `guests` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `full_name` VARCHAR(150) NOT NULL,
    `gender` ENUM('MALE', 'FEMALE') NULL,
    `phone_whatsapp` VARCHAR(50) NULL,
    `identity_type` ENUM('KTP', 'PASSPORT', 'SIM', 'OTHER') NOT NULL DEFAULT 'KTP',
    `identity_number` VARCHAR(100) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Header Reservasi (Invoice Utama)
DROP TABLE IF EXISTS `reservations`;
CREATE TABLE `reservations` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `booking_code` VARCHAR(40) NOT NULL UNIQUE,
    `guest_id` INT NOT NULL,
    `booking_channel_id` INT NOT NULL,
    `reservation_status` ENUM('RESERVED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'HOUSE_USE') NOT NULL DEFAULT 'RESERVED',
    
    -- Penalti ECI & LCO
    `early_check_in_fee` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `late_check_out_fee` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    
    -- Finansial
    `gross_room_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `ota_fee_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `net_revenue_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `payment_status` ENUM('UNPAID', 'PARTIAL_DP', 'PAID', 'REFUNDED') NOT NULL DEFAULT 'UNPAID',
    
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_reservations_guest` FOREIGN KEY (`guest_id`) REFERENCES `guests`(`id`),
    CONSTRAINT `fk_reservations_channel` FOREIGN KEY (`booking_channel_id`) REFERENCES `booking_channels`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Detail Menginap Harian (Mendukung Pindah Kamar)
DROP TABLE IF EXISTS `reservation_stays`;
CREATE TABLE `reservation_stays` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `reservation_id` BIGINT NOT NULL,
    `unit_id` INT NOT NULL, 
    `stay_date` DATE NOT NULL,
    `nightly_rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `stay_status` ENUM('ACTIVE', 'MOVED_FROM', 'RELEASED_BY_CANCEL') NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT `fk_stays_reservation` FOREIGN KEY (`reservation_id`) REFERENCES `reservations`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_stays_unit` FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Jurnal Transaksi (Kasir & Laporan Keuangan)
DROP TABLE IF EXISTS `transactions`;
CREATE TABLE `transactions` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `reservation_id` BIGINT NULL,
    `user_id` INT NOT NULL,
    `transaction_type` ENUM('PAYMENT', 'REFUND', 'ADD_ON', 'PENALTY', 'OPERATIONAL_EXPENSE') NOT NULL,
    `amount` DECIMAL(12,2) NOT NULL,
    `cash_flow_direction` ENUM('CASH_IN', 'CASH_OUT') NOT NULL,
    `payment_method` ENUM('CASH', 'TRANSFER', 'QRIS', 'OTA_VCC') NOT NULL,
    `notes` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_transactions_reservation` FOREIGN KEY (`reservation_id`) REFERENCES `reservations`(`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_transactions_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Re-enable Foreign Key checks
SET FOREIGN_KEY_CHECKS = 1;


-- ========================================================
-- DATA AWAL (INITIAL SEED DATA)
-- ========================================================

-- 1. Default Users (Passwords: admin123 and staff123 hashed with bcrypt $2a$10$)
INSERT INTO `users` (`id`, `name`, `username`, `password_hash`, `role`, `is_active`) VALUES
(1, 'Administrator', 'admin', '$2a$10$4guN9T4U02ClVooTE4NbleiVs.AQlSx8VEuAfjvhWmSxwbsC8HAqS', 'ADMIN', 1),
(2, 'Staff Front Desk', 'staff', '$2a$10$1VTAr23k3QVsfcdWPNeFV.egmekC9IgiwRkZb9TtY9R3r0dFCjLR2', 'STAFF', 1);

-- 2. Booking Channels
INSERT INTO `booking_channels` (`id`, `code`, `name`, `channel_type`, `default_fee_percentage`) VALUES
(1, 'TRAVELOKA', 'Traveloka', 'OTA', 17.00),
(2, 'BOOKING_COM', 'Booking.com', 'OTA', 15.00),
(3, 'TIKET_COM', 'Tiket.com', 'OTA', 15.00),
(4, 'WHATSAPP', 'WhatsApp', 'DIRECT', 0.00),
(5, 'WALK_IN', 'Walk-In', 'DIRECT', 0.00),
(6, 'HOUSE_USE', 'House Use', 'INTERNAL', 0.00);

-- 3. Units (14 Unit Aktif, Kamar 105 Tidak Digunakan)
-- 3a. Dormitory Rooms (Container)
INSERT INTO `units` (`id`, `unit_code`, `unit_name`, `room_type_label`, `unit_category`, `gender_policy`, `parent_unit_id`, `status`) VALUES
(1, 'RM-101', 'Dorm 101', 'Dormitory Female', 'DORM_ROOM', 'FEMALE_ONLY', NULL, 'AVAILABLE'),
(2, 'RM-102', 'Dorm 102', 'Dormitory Male', 'DORM_ROOM', 'MALE_ONLY', NULL, 'AVAILABLE');

-- 3b. Dormitory Beds (8 Bed aktif)
INSERT INTO `units` (`id`, `unit_code`, `unit_name`, `room_type_label`, `unit_category`, `gender_policy`, `parent_unit_id`, `status`) VALUES
(3, '101-Bed-1', 'Bed 1 - Dorm 101', 'Dormitory Bed Female', 'DORM_BED', 'FEMALE_ONLY', 1, 'AVAILABLE'),
(4, '101-Bed-2', 'Bed 2 - Dorm 101', 'Dormitory Bed Female', 'DORM_BED', 'FEMALE_ONLY', 1, 'AVAILABLE'),
(5, '101-Bed-3', 'Bed 3 - Dorm 101', 'Dormitory Bed Female', 'DORM_BED', 'FEMALE_ONLY', 1, 'AVAILABLE'),
(6, '101-Bed-4', 'Bed 4 - Dorm 101', 'Dormitory Bed Female', 'DORM_BED', 'FEMALE_ONLY', 1, 'AVAILABLE'),
(7, '102-Bed-1', 'Bed 1 - Dorm 102', 'Dormitory Bed Male', 'DORM_BED', 'MALE_ONLY', 2, 'AVAILABLE'),
(8, '102-Bed-2', 'Bed 2 - Dorm 102', 'Dormitory Bed Male', 'DORM_BED', 'MALE_ONLY', 2, 'AVAILABLE'),
(9, '102-Bed-3', 'Bed 3 - Dorm 102', 'Dormitory Bed Male', 'DORM_BED', 'MALE_ONLY', 2, 'AVAILABLE'),
(10, '102-Bed-4', 'Bed 4 - Dorm 102', 'Dormitory Bed Male', 'DORM_BED', 'MALE_ONLY', 2, 'AVAILABLE');

-- 3c. Lantai 1 Kamar Privat (2 Kamar)
INSERT INTO `units` (`id`, `unit_code`, `unit_name`, `room_type_label`, `unit_category`, `gender_policy`, `parent_unit_id`, `status`) VALUES
(11, 'RM-103', 'Room 103', 'Private Twin AC Room', 'PRIVATE_ROOM', 'MIXED', NULL, 'AVAILABLE'),
(12, 'RM-104', 'Room 104', 'Private Standard Room', 'PRIVATE_ROOM', 'MIXED', NULL, 'AVAILABLE');

-- 3d. Lantai 2 Kamar Privat (4 Kamar)
INSERT INTO `units` (`id`, `unit_code`, `unit_name`, `room_type_label`, `unit_category`, `gender_policy`, `parent_unit_id`, `status`) VALUES
(13, 'RM-201', 'Room 201 balcony', 'Private Basic Fan Room', 'PRIVATE_ROOM', 'MIXED', NULL, 'AVAILABLE'),
(14, 'RM-202', 'Room 202', 'Private Basic Fan Room', 'PRIVATE_ROOM', 'MIXED', NULL, 'AVAILABLE'),
(15, 'RM-203', 'Room 203', 'Private Basic Fan Room', 'PRIVATE_ROOM', 'MIXED', NULL, 'AVAILABLE'),
(16, 'RM-204', 'Room 204', 'Private Basic Fan Room', 'PRIVATE_ROOM', 'MIXED', NULL, 'AVAILABLE');
