-- FoodBridge MySQL Relational Schema Reference
-- Note: Hibernate (spring.jpa.hibernate.ddl-auto=update) also auto-creates/updates these tables on startup.

CREATE DATABASE IF NOT EXISTS foodbridge_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE foodbridge_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(40) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('DONOR', 'NGO', 'ADMIN') NOT NULL,
  organization_name VARCHAR(180) NOT NULL,
  organization_type VARCHAR(100) NOT NULL,
  address VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  registration_doc_number VARCHAR(100),
  verification_status ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'APPROVED',
  verification_notes VARCHAR(500),
  account_status ENUM('ACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS food_donations (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  donor_id BIGINT NOT NULL,
  food_name VARCHAR(180) NOT NULL,
  category ENUM('COOKED_FOOD', 'BAKERY_BREAD', 'FRESH_PRODUCE', 'PACKAGED_DRY_GOODS', 'DAIRY_BEVERAGES') NOT NULL,
  dietary_type VARCHAR(40) NOT NULL,
  total_quantity INT NOT NULL,
  remaining_quantity INT NOT NULL,
  unit VARCHAR(30) NOT NULL DEFAULT 'servings',
  preparation_time DATETIME NOT NULL,
  pickup_deadline DATETIME NOT NULL,
  storage_conditions ENUM('HOT_HOLDING', 'REFRIGERATED', 'ROOM_TEMPERATURE', 'FROZEN') NOT NULL,
  allergens VARCHAR(300) NOT NULL,
  safety_checklist_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
  pickup_address VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  contact_phone VARCHAR(40) NOT NULL,
  notes VARCHAR(600),
  image_url VARCHAR(500),
  status ENUM('AVAILABLE', 'PARTIALLY_RESERVED', 'RESERVED', 'COMPLETED', 'EXPIRED', 'FLAGGED') NOT NULL DEFAULT 'AVAILABLE',
  flagged_reason VARCHAR(400),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_donation_donor FOREIGN KEY (donor_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS donation_requests (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  donation_id BIGINT NOT NULL,
  ngo_id BIGINT NOT NULL,
  requested_quantity INT NOT NULL,
  expected_pickup_time VARCHAR(120) NOT NULL,
  people_to_serve INT NOT NULL,
  message VARCHAR(600),
  status ENUM('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED') NOT NULL DEFAULT 'PENDING',
  rejection_reason VARCHAR(400),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_request_donation FOREIGN KEY (donation_id) REFERENCES food_donations(id),
  CONSTRAINT fk_request_ngo FOREIGN KEY (ngo_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS pickup_schedules (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  request_id BIGINT NOT NULL UNIQUE,
  scheduled_date VARCHAR(30) NOT NULL,
  scheduled_time VARCHAR(60) NOT NULL,
  pickup_location VARCHAR(255) NOT NULL,
  donor_contact VARCHAR(40) NOT NULL,
  ngo_contact VARCHAR(40) NOT NULL,
  pickup_code VARCHAR(20) NOT NULL,
  status ENUM('SCHEDULED', 'IN_PROGRESS', 'COLLECTED') NOT NULL DEFAULT 'SCHEDULED',
  ngo_confirmed_at DATETIME,
  donor_confirmed_at DATETIME,
  CONSTRAINT fk_pickup_request FOREIGN KEY (request_id) REFERENCES donation_requests(id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  recipient_id BIGINT NOT NULL,
  title VARCHAR(180) NOT NULL,
  message VARCHAR(600) NOT NULL,
  type ENUM('REQUEST_RECEIVED', 'REQUEST_APPROVED', 'REQUEST_REJECTED', 'PICKUP_UPDATE', 'VERIFICATION_UPDATE', 'MODERATION') NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (recipient_id) REFERENCES users(id)
);
