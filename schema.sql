-- ============================================================
-- Metro Route and Pass Management System
-- MySQL Database Schema — 15 Tables + Views + Sample Data
-- ============================================================

CREATE DATABASE IF NOT EXISTS metro_db;
USE metro_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS validation_logs;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS seats;
DROP TABLE IF EXISTS schedules;
DROP TABLE IF EXISTS trains;
DROP TABLE IF EXISTS trip_logs;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS passes;
DROP TABLE IF EXISTS pass_types;
DROP TABLE IF EXISTS fares;
DROP TABLE IF EXISTS route_stations;
DROP TABLE IF EXISTS routes;
DROP TABLE IF EXISTS stations;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- TABLE 1: users
-- ============================================================
CREATE TABLE users (
  user_id       INT PRIMARY KEY AUTO_INCREMENT,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone         VARCHAR(15) UNIQUE,
  user_type     ENUM('commuter','admin','superadmin') NOT NULL DEFAULT 'commuter',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE 2: stations
-- ============================================================
CREATE TABLE stations (
  station_id   INT PRIMARY KEY AUTO_INCREMENT,
  station_name VARCHAR(100) NOT NULL UNIQUE,
  line_color   VARCHAR(30) DEFAULT 'Blue',
  zone         TINYINT NOT NULL CHECK (zone BETWEEN 1 AND 5),
  latitude     DECIMAL(9,6),
  longitude    DECIMAL(9,6),
  is_active    TINYINT(1) NOT NULL DEFAULT 1
);

-- ============================================================
-- TABLE 3: routes
-- ============================================================
CREATE TABLE routes (
  route_id         INT PRIMARY KEY AUTO_INCREMENT,
  route_name       VARCHAR(100) NOT NULL UNIQUE,
  start_station_id INT,
  end_station_id   INT,
  total_stops      INT NOT NULL DEFAULT 0,
  FOREIGN KEY (start_station_id) REFERENCES stations(station_id) ON UPDATE CASCADE,
  FOREIGN KEY (end_station_id)   REFERENCES stations(station_id) ON UPDATE CASCADE
);

-- ============================================================
-- TABLE 4: route_stations (junction — M:N)
-- ============================================================
CREATE TABLE route_stations (
  route_id              INT NOT NULL,
  station_id            INT NOT NULL,
  stop_order            INT NOT NULL,
  distance_from_start_km DECIMAL(6,2) DEFAULT 0.00,
  PRIMARY KEY (route_id, station_id),
  FOREIGN KEY (route_id)   REFERENCES routes(route_id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (station_id) REFERENCES stations(station_id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ============================================================
-- TABLE 5: pass_types
-- ============================================================
CREATE TABLE pass_types (
  pass_type_id    INT PRIMARY KEY AUTO_INCREMENT,
  type_name       VARCHAR(80) NOT NULL UNIQUE,
  duration_days   INT NOT NULL CHECK (duration_days > 0),
  base_price      DECIMAL(8,2) NOT NULL CHECK (base_price >= 0),
  concession_type VARCHAR(30) DEFAULT 'none',
  discount_pct    DECIMAL(5,2) DEFAULT 0.00
);

-- ============================================================
-- TABLE 6: passes
-- ============================================================
CREATE TABLE passes (
  pass_id      INT PRIMARY KEY AUTO_INCREMENT,
  user_id      INT NOT NULL,
  pass_type_id INT NOT NULL,
  qr_code      VARCHAR(255) NOT NULL UNIQUE,
  issue_date   DATE NOT NULL,
  expiry_date  DATE NOT NULL,
  status       ENUM('active','expired','suspended') NOT NULL DEFAULT 'active',
  amount_paid  DECIMAL(8,2) NOT NULL CHECK (amount_paid >= 0),
  CONSTRAINT fk_pass_user FOREIGN KEY (user_id)
    REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_pass_type FOREIGN KEY (pass_type_id)
    REFERENCES pass_types(pass_type_id) ON UPDATE CASCADE,
  CONSTRAINT chk_dates CHECK (expiry_date > issue_date)
);

ALTER TABLE passes ADD INDEX idx_expiry (expiry_date);
ALTER TABLE passes ADD INDEX idx_pass_user (user_id);
ALTER TABLE passes ADD INDEX idx_pass_status (status);

-- ============================================================
-- TABLE 7: transactions
-- ============================================================
CREATE TABLE transactions (
  txn_id         INT PRIMARY KEY AUTO_INCREMENT,
  pass_id        INT NOT NULL,
  user_id        INT NOT NULL,
  amount         DECIMAL(8,2) NOT NULL CHECK (amount >= 0),
  payment_method ENUM('UPI','Card','Cash','NetBanking') NOT NULL DEFAULT 'UPI',
  txn_date       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status         ENUM('SUCCESS','FAILED','PENDING') NOT NULL DEFAULT 'SUCCESS',
  FOREIGN KEY (pass_id) REFERENCES passes(pass_id) ON UPDATE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON UPDATE CASCADE
);

-- ============================================================
-- TABLE 8: fares
-- ============================================================
CREATE TABLE fares (
  fare_id         INT PRIMARY KEY AUTO_INCREMENT,
  from_station_id INT NOT NULL,
  to_station_id   INT NOT NULL,
  fare_amount     DECIMAL(6,2) NOT NULL CHECK (fare_amount > 0),
  zone_based      TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (from_station_id) REFERENCES stations(station_id) ON UPDATE CASCADE,
  FOREIGN KEY (to_station_id)   REFERENCES stations(station_id) ON UPDATE CASCADE,
  UNIQUE (from_station_id, to_station_id)
);

-- ============================================================
-- TABLE 9: trains
-- ============================================================
CREATE TABLE trains (
  train_id       INT PRIMARY KEY AUTO_INCREMENT,
  train_number   VARCHAR(20) NOT NULL UNIQUE,
  route_id       INT,
  capacity       INT NOT NULL DEFAULT 300,
  current_status ENUM('running','maintenance','idle') NOT NULL DEFAULT 'idle',
  FOREIGN KEY (route_id) REFERENCES routes(route_id) ON UPDATE CASCADE
);

-- ============================================================
-- TABLE 10: schedules
-- ============================================================
CREATE TABLE schedules (
  schedule_id    INT PRIMARY KEY AUTO_INCREMENT,
  route_id       INT NOT NULL,
  train_id       INT NOT NULL,
  departure_time TIME NOT NULL,
  arrival_time   TIME NOT NULL,
  days_of_week   VARCHAR(50) NOT NULL DEFAULT 'Mon-Sun',
  FOREIGN KEY (route_id) REFERENCES routes(route_id) ON UPDATE CASCADE,
  FOREIGN KEY (train_id) REFERENCES trains(train_id) ON UPDATE CASCADE
);

-- ============================================================
-- TABLE 11: seats
-- ============================================================
CREATE TABLE seats (
  seat_id     INT PRIMARY KEY AUTO_INCREMENT,
  train_id    INT NOT NULL,
  coach_name  VARCHAR(30) NOT NULL,
  seat_number VARCHAR(10) NOT NULL,
  seat_type   ENUM('regular','premium','wheelchair') NOT NULL DEFAULT 'regular',
  status      ENUM('available','booked','maintenance') NOT NULL DEFAULT 'available',
  FOREIGN KEY (train_id) REFERENCES trains(train_id) ON UPDATE CASCADE,
  UNIQUE (train_id, coach_name, seat_number)
);

-- ============================================================
-- TABLE 12: trip_logs
-- ============================================================
CREATE TABLE trip_logs (
  log_id           INT PRIMARY KEY AUTO_INCREMENT,
  pass_id          INT NOT NULL,
  user_id          INT NOT NULL,
  entry_station_id INT NOT NULL,
  exit_station_id  INT,
  entry_time       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  exit_time        DATETIME,
  fare_charged     DECIMAL(6,2) DEFAULT 0.00,
  FOREIGN KEY (pass_id)          REFERENCES passes(pass_id) ON UPDATE CASCADE,
  FOREIGN KEY (user_id)          REFERENCES users(user_id) ON UPDATE CASCADE,
  FOREIGN KEY (entry_station_id) REFERENCES stations(station_id) ON UPDATE CASCADE,
  FOREIGN KEY (exit_station_id)  REFERENCES stations(station_id) ON UPDATE CASCADE
);

-- ============================================================
-- TABLE 13: bookings
-- ============================================================
CREATE TABLE bookings (
  booking_id   INT PRIMARY KEY AUTO_INCREMENT,
  user_id      INT NOT NULL,
  seat_id      INT NOT NULL,
  pass_id      INT,
  journey_date DATE NOT NULL,
  status       ENUM('confirmed','cancelled','completed') NOT NULL DEFAULT 'confirmed',
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON UPDATE CASCADE,
  FOREIGN KEY (seat_id) REFERENCES seats(seat_id) ON UPDATE CASCADE,
  FOREIGN KEY (pass_id) REFERENCES passes(pass_id) ON UPDATE CASCADE
);

-- ============================================================
-- TABLE 14: validation_logs
-- ============================================================
CREATE TABLE validation_logs (
  val_id           INT PRIMARY KEY AUTO_INCREMENT,
  pass_id          INT NOT NULL,
  station_id       INT NOT NULL,
  scan_time        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_valid         TINYINT(1) NOT NULL DEFAULT 1,
  rejection_reason VARCHAR(100),
  FOREIGN KEY (pass_id)    REFERENCES passes(pass_id) ON UPDATE CASCADE,
  FOREIGN KEY (station_id) REFERENCES stations(station_id) ON UPDATE CASCADE
);

-- ============================================================
-- TABLE 15: notifications
-- ============================================================
CREATE TABLE notifications (
  notif_id   INT PRIMARY KEY AUTO_INCREMENT,
  user_id    INT NOT NULL,
  message    TEXT NOT NULL,
  type       ENUM('expiry_warning','renewal','system','promo') NOT NULL DEFAULT 'system',
  is_read    TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ============================================================
-- VIEW: v_active_passes
-- ============================================================
CREATE OR REPLACE VIEW v_active_passes AS
SELECT p.pass_id,
       u.name        AS commuter_name,
       u.email,
       pt.type_name  AS pass_type,
       p.issue_date,
       p.expiry_date,
       DATEDIFF(p.expiry_date, CURDATE()) AS days_left,
       p.qr_code
FROM passes p
JOIN users u       ON p.user_id = u.user_id
JOIN pass_types pt ON p.pass_type_id = pt.pass_type_id
WHERE p.status = 'active';

-- ============================================================
-- SAMPLE DATA
-- ============================================================

-- Stations (Pune Metro — Blue Line + Purple Line)
INSERT INTO stations (station_name, line_color, zone, latitude, longitude) VALUES
  ('PCMC',             'Purple', 1, 18.6511, 73.7618),
  ('Sant Tukaram Nagar','Purple', 1, 18.6403, 73.7899),
  ('Bhosari',          'Purple', 1, 18.6286, 73.7985),
  ('Kasarwadi',        'Purple', 2, 18.6150, 73.8030),
  ('Phugewadi',        'Purple', 2, 18.5978, 73.8175),
  ('Dapodi',           'Purple', 2, 18.5898, 73.8278),
  ('Bopodi',           'Purple', 3, 18.5768, 73.8393),
  ('Khadki',           'Purple', 3, 18.5653, 73.8451),
  ('Range Hills',      'Purple', 3, 18.5558, 73.8478),
  ('Shivajinagar',     'Purple', 4, 18.5388, 73.8510),
  ('Civil Court',      'Purple', 4, 18.5270, 73.8558),
  ('Budhwar Peth',     'Purple', 4, 18.5155, 73.8569),
  ('Mandai',           'Purple', 5, 18.5100, 73.8582),
  ('Swargate',         'Purple', 5, 18.5018, 73.8636),
  ('Vanaz',            'Blue',   1, 18.5128, 73.8070),
  ('Anand Nagar',      'Blue',   1, 18.5175, 73.8185),
  ('Ideal Colony',     'Blue',   2, 18.5192, 73.8289),
  ('Nal Stop',         'Blue',   2, 18.5200, 73.8380),
  ('Garware College',  'Blue',   3, 18.5198, 73.8430),
  ('Deccan Gymkhana',  'Blue',   3, 18.5185, 73.8490),
  ('Chhatrapati Sambhaji Udyan', 'Blue', 4, 18.5150, 73.8555),
  ('PMC',              'Blue',   4, 18.5128, 73.8610),
  ('Mangalwar Peth',   'Blue',   4, 18.5100, 73.8680),
  ('Pune Railway Station','Blue', 5, 18.5288, 73.8740),
  ('Ruby Hall Clinic', 'Blue',   5, 18.5350, 73.8810);

-- Routes
INSERT INTO routes (route_name, start_station_id, end_station_id, total_stops) VALUES
  ('Purple Line — PCMC to Swargate', 1, 14, 14),
  ('Blue Line — Vanaz to Ruby Hall',  15, 25, 11);

-- Route Stations — Purple Line
INSERT INTO route_stations (route_id, station_id, stop_order, distance_from_start_km) VALUES
  (1, 1,  1,  0.00), (1, 2,  2,  2.10), (1, 3,  3,  3.50),
  (1, 4,  4,  5.20), (1, 5,  5,  7.10), (1, 6,  6,  8.40),
  (1, 7,  7, 10.00), (1, 8,  8, 11.30), (1, 9,  9, 12.50),
  (1, 10, 10, 14.20), (1, 11, 11, 15.80), (1, 12, 12, 16.90),
  (1, 13, 13, 17.50), (1, 14, 14, 18.80);

-- Route Stations — Blue Line
INSERT INTO route_stations (route_id, station_id, stop_order, distance_from_start_km) VALUES
  (2, 15, 1, 0.00), (2, 16, 2, 1.30), (2, 17, 3, 2.60),
  (2, 18, 4, 3.80), (2, 19, 5, 4.90), (2, 20, 6, 5.80),
  (2, 21, 7, 7.10), (2, 22, 8, 8.20), (2, 23, 9, 9.50),
  (2, 24, 10, 11.00), (2, 25, 11, 12.30);

-- Pass Types
INSERT INTO pass_types (type_name, duration_days, base_price, concession_type, discount_pct) VALUES
  ('Monthly Pass',           30, 800.00,  'none',    0.00),
  ('Quarterly Pass',         90, 2200.00, 'none',    0.00),
  ('Student Monthly',        30, 500.00,  'student', 37.50),
  ('Senior Citizen Monthly', 30, 400.00,  'senior',  50.00);

-- Users
INSERT INTO users (name, email, password_hash, phone, user_type) VALUES
  ('Rahul Sharma',  'rahul@email.com',  'hashed_pw', '9876543210', 'commuter'),
  ('Priya Deshmukh','priya@email.com',  'hashed_pw', '9123456780', 'commuter'),
  ('Amit Joshi',    'amit@email.com',   'hashed_pw', '9988776655', 'commuter'),
  ('Sneha Kulkarni','sneha@email.com',  'hashed_pw', '9977665544', 'admin'),
  ('Admin Metro',   'admin@metro.com',  'hashed_pw', '9000000001', 'superadmin');

-- Passes
INSERT INTO passes (user_id, pass_type_id, qr_code, issue_date, expiry_date, status, amount_paid) VALUES
  (1, 1, 'QR-USR1-PASS001-20250301', '2025-03-01', '2025-03-31', 'active',  800.00),
  (2, 3, 'QR-USR2-PASS002-20250215', '2025-02-15', '2025-03-17', 'active',  500.00),
  (3, 2, 'QR-USR3-PASS003-20250101', '2025-01-01', '2025-04-01', 'active',  2200.00),
  (1, 4, 'QR-USR1-PASS004-20241201', '2024-12-01', '2024-12-31', 'expired', 400.00),
  (2, 1, 'QR-USR2-PASS005-20250301', '2025-03-01', '2025-03-31', 'active',  800.00);

-- Transactions
INSERT INTO transactions (pass_id, user_id, amount, payment_method, txn_date, status) VALUES
  (1, 1, 800.00,  'UPI',  '2025-03-01 09:15:00', 'SUCCESS'),
  (2, 2, 500.00,  'Card', '2025-02-15 10:30:00', 'SUCCESS'),
  (3, 3, 2200.00, 'UPI',  '2025-01-01 08:00:00', 'SUCCESS'),
  (4, 1, 400.00,  'Cash', '2024-12-01 11:00:00', 'SUCCESS'),
  (5, 2, 800.00,  'NetBanking', '2025-03-01 14:20:00', 'SUCCESS');

-- Fares (sample pairs)
INSERT INTO fares (from_station_id, to_station_id, fare_amount, zone_based) VALUES
  (1, 6,  15.00, 1), (1, 10, 25.00, 1), (1, 14, 30.00, 1),
  (6, 10, 15.00, 1), (6, 14, 20.00, 1), (10, 14, 10.00, 1),
  (15, 20, 15.00, 1), (15, 25, 25.00, 1), (20, 25, 15.00, 1),
  (1, 5,  10.00, 1), (5, 9, 10.00, 1), (9, 14, 10.00, 1);

-- Trains
INSERT INTO trains (train_number, route_id, capacity, current_status) VALUES
  ('PM-PL-001', 1, 300, 'running'),
  ('PM-PL-002', 1, 300, 'running'),
  ('PM-BL-001', 2, 300, 'running'),
  ('PM-BL-002', 2, 300, 'maintenance');

-- Schedules
INSERT INTO schedules (route_id, train_id, departure_time, arrival_time, days_of_week) VALUES
  (1, 1, '06:00:00', '06:45:00', 'Mon-Sun'),
  (1, 1, '08:00:00', '08:45:00', 'Mon-Sun'),
  (1, 2, '07:00:00', '07:45:00', 'Mon-Sat'),
  (2, 3, '06:30:00', '07:10:00', 'Mon-Sun'),
  (2, 3, '09:00:00', '09:40:00', 'Mon-Sun');

-- Seats (Train 1 — Coach A & B, 10 seats each)
INSERT INTO seats (train_id, coach_name, seat_number, seat_type, status) VALUES
  (1, 'Coach A', 'A1', 'regular', 'available'),
  (1, 'Coach A', 'A2', 'regular', 'available'),
  (1, 'Coach A', 'A3', 'regular', 'booked'),
  (1, 'Coach A', 'A4', 'premium', 'available'),
  (1, 'Coach A', 'A5', 'premium', 'available'),
  (1, 'Coach A', 'A6', 'regular', 'available'),
  (1, 'Coach A', 'A7', 'regular', 'booked'),
  (1, 'Coach A', 'A8', 'wheelchair', 'available'),
  (1, 'Coach B', 'B1', 'regular', 'available'),
  (1, 'Coach B', 'B2', 'regular', 'available'),
  (1, 'Coach B', 'B3', 'premium', 'booked'),
  (1, 'Coach B', 'B4', 'regular', 'available'),
  (1, 'Coach B', 'B5', 'regular', 'available'),
  (1, 'Coach B', 'B6', 'wheelchair', 'available'),
  (3, 'Coach A', 'A1', 'regular', 'available'),
  (3, 'Coach A', 'A2', 'regular', 'available'),
  (3, 'Coach A', 'A3', 'premium', 'available'),
  (3, 'Coach A', 'A4', 'regular', 'booked'),
  (3, 'Coach B', 'B1', 'regular', 'available'),
  (3, 'Coach B', 'B2', 'regular', 'available');

-- Trip Logs
INSERT INTO trip_logs (pass_id, user_id, entry_station_id, exit_station_id, entry_time, exit_time, fare_charged) VALUES
  (1, 1, 1, 10, '2025-03-05 08:15:00', '2025-03-05 08:50:00', 25.00),
  (1, 1, 10, 1, '2025-03-05 18:00:00', '2025-03-05 18:35:00', 25.00),
  (2, 2, 6, 14, '2025-03-04 09:00:00', '2025-03-04 09:25:00', 20.00),
  (3, 3, 15, 25, '2025-03-03 07:30:00', '2025-03-03 08:05:00', 25.00),
  (5, 2, 1, 6,  '2025-03-06 08:00:00', '2025-03-06 08:20:00', 15.00),
  (1, 1, 1, 14, '2025-03-07 08:10:00', '2025-03-07 08:55:00', 30.00),
  (3, 3, 20, 25, '2025-03-07 17:45:00', '2025-03-07 18:05:00', 15.00),
  (1, 1, 5, 9,  '2025-02-20 08:30:00', '2025-02-20 08:50:00', 10.00),
  (2, 2, 1, 14, '2025-02-18 09:00:00', '2025-02-18 09:45:00', 30.00),
  (3, 3, 15, 20, '2025-02-15 07:00:00', '2025-02-15 07:25:00', 15.00);

-- Bookings
INSERT INTO bookings (user_id, seat_id, pass_id, journey_date, status) VALUES
  (1, 3,  1, '2025-03-05', 'completed'),
  (2, 7,  2, '2025-03-04', 'completed'),
  (3, 11, 3, '2025-03-03', 'confirmed'),
  (1, 18, 1, '2025-03-07', 'confirmed');

-- Validation Logs
INSERT INTO validation_logs (pass_id, station_id, scan_time, is_valid, rejection_reason) VALUES
  (1, 1,  '2025-03-05 08:14:00', 1, NULL),
  (1, 10, '2025-03-05 08:50:00', 1, NULL),
  (2, 6,  '2025-03-04 08:59:00', 1, NULL),
  (4, 1,  '2025-03-06 08:00:00', 0, 'Pass expired'),
  (4, 10, '2025-03-06 09:00:00', 0, 'Pass expired'),
  (3, 15, '2025-03-03 07:29:00', 1, NULL),
  (1, 1,  '2025-03-07 08:09:00', 1, NULL),
  (1, 14, '2025-03-07 08:55:00', 1, NULL);

-- Notifications
INSERT INTO notifications (user_id, message, type, is_read) VALUES
  (1, 'Your Monthly Pass expires on 2025-03-31. Renew now!', 'expiry_warning', 0),
  (2, 'Your Student Monthly pass expires on 2025-03-17. Only 10 days left!', 'expiry_warning', 0),
  (3, 'Your Quarterly Pass is active until 2025-04-01.', 'system', 1),
  (1, 'New promo: Get 10% off on Quarterly passes this month!', 'promo', 0),
  (2, 'Pass renewed successfully.', 'renewal', 1);

SELECT 'Metro DB created successfully with all 15 tables and sample data!' AS Status;
