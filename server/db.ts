import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'foodbridge.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('DONOR', 'NGO', 'ADMIN')),
      organization_name TEXT NOT NULL,
      organization_type TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      registration_doc_number TEXT,
      verification_status TEXT NOT NULL CHECK(verification_status IN ('PENDING', 'APPROVED', 'REJECTED')),
      verification_notes TEXT,
      account_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(account_status IN ('ACTIVE', 'SUSPENDED')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS donations (
      id TEXT PRIMARY KEY,
      donor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      food_name TEXT NOT NULL,
      category TEXT NOT NULL,
      dietary_type TEXT NOT NULL,
      total_quantity INTEGER NOT NULL CHECK(total_quantity > 0),
      remaining_quantity INTEGER NOT NULL CHECK(remaining_quantity >= 0),
      unit TEXT NOT NULL CHECK(unit IN ('servings', 'kg', 'boxes')),
      preparation_time TEXT NOT NULL,
      pickup_deadline TEXT NOT NULL,
      storage_conditions TEXT NOT NULL,
      allergens_json TEXT NOT NULL,
      safety_checklist_confirmed INTEGER NOT NULL DEFAULT 1,
      pickup_address TEXT NOT NULL,
      city TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('AVAILABLE', 'PARTIALLY_RESERVED', 'RESERVED', 'COMPLETED', 'EXPIRED', 'FLAGGED')),
      flagged_reason TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS donation_requests (
      id TEXT PRIMARY KEY,
      donation_id TEXT NOT NULL REFERENCES donations(id) ON DELETE CASCADE,
      donor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      ngo_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      requested_quantity INTEGER NOT NULL CHECK(requested_quantity > 0),
      expected_pickup_time TEXT NOT NULL,
      people_to_serve INTEGER NOT NULL CHECK(people_to_serve > 0),
      message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED')),
      rejection_reason TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pickups (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL UNIQUE REFERENCES donation_requests(id) ON DELETE CASCADE,
      scheduled_date TEXT NOT NULL,
      scheduled_time TEXT NOT NULL,
      pickup_location TEXT NOT NULL,
      donor_contact TEXT NOT NULL,
      ngo_contact TEXT NOT NULL,
      pickup_code TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('SCHEDULED', 'IN_PROGRESS', 'COLLECTED')),
      ngo_confirmed_at TEXT,
      donor_confirmed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      recipient_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_donations_status ON donations(status);
    CREATE INDEX IF NOT EXISTS idx_donations_donor ON donations(donor_id);
    CREATE INDEX IF NOT EXISTS idx_requests_donation ON donation_requests(donation_id);
    CREATE INDEX IF NOT EXISTS idx_requests_donor ON donation_requests(donor_id);
    CREATE INDEX IF NOT EXISTS idx_requests_ngo ON donation_requests(ngo_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_user_id);
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number };
  if (countRow.cnt === 0) {
    seedInitialData();
  }
}

function isoOffset(hoursOffset: number): string {
  return new Date(Date.now() + hoursOffset * 3600 * 1000).toISOString();
}

export function seedInitialData(): void {
  const demoPassHash = hashPassword('password123');

  const insertUser = db.prepare(`
    INSERT INTO users (
      id, full_name, email, phone, password_hash, role,
      organization_name, organization_type, address, city,
      registration_doc_number, verification_status, verification_notes,
      account_status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)
  `);

  const seedUsers = [
    [
      'usr_donor_1',
      'Lakshmi Narayanan',
      'donor@foodbridge.org',
      '+91 98422 41108',
      demoPassHash,
      'DONOR',
      'Annapoorna Grand Kitchen',
      'Restaurant',
      '42 Omalur Main Road, Five Roads',
      'Salem',
      null,
      'APPROVED',
      null,
      isoOffset(-240),
    ],
    [
      'usr_donor_2',
      'Karthik Subramanian',
      'hall@foodbridge.org',
      '+91 94431 77290',
      demoPassHash,
      'DONOR',
      'Sri Lakshmi Marriage Hall',
      'Marriage Hall',
      '118 Junction Main Road, Fairlands',
      'Salem',
      null,
      'APPROVED',
      null,
      isoOffset(-190),
    ],
    [
      'usr_donor_3',
      'Deepak Menon',
      'bakery@foodbridge.org',
      '+91 98940 31562',
      demoPassHash,
      'DONOR',
      'Hearthstone Artisanal Bakery',
      'Bakery & Cafe',
      '14 Race Course Road',
      'Coimbatore',
      null,
      'APPROVED',
      null,
      isoOffset(-160),
    ],
    [
      'usr_ngo_1',
      'Meenakshi Sundaram',
      'ngo@foodbridge.org',
      '+91 97894 55310',
      demoPassHash,
      'NGO',
      'Hope Harbor Trust',
      'Community Shelter & Kitchen',
      '27 Hasthampatti Cross Street',
      'Salem',
      'TN-NGO-2021-4812',
      'APPROVED',
      '80G & Trust Deed verified by regional coordinator.',
      isoOffset(-210),
    ],
    [
      'usr_ngo_2',
      'Arjun Raghavan',
      'pending@foodbridge.org',
      '+91 96009 84211',
      demoPassHash,
      'NGO',
      'Grace Meals Foundation',
      'Orphanage & Outreach',
      '9 Perundurai Road, Sampath Nagar',
      'Erode',
      'TN-NGO-2024-9034',
      'PENDING',
      'Submitted trust certificate and FSSAI distribution declaration.',
      isoOffset(-18),
    ],
    [
      'usr_ngo_3',
      'Nadia Fernandez',
      'shelter@foodbridge.org',
      '+91 98401 66423',
      demoPassHash,
      'NGO',
      'Mercy Care Collective',
      'Elder Care & Night Shelter',
      '63 Avinashi Road, Peelamedu',
      'Coimbatore',
      'TN-NGO-2020-3109',
      'APPROVED',
      'Verified shelter kitchen & refrigerated transport.',
      isoOffset(-320),
    ],
  ];

  const insertDonation = db.prepare(`
    INSERT INTO donations (
      id, donor_id, food_name, category, dietary_type,
      total_quantity, remaining_quantity, unit, preparation_time,
      pickup_deadline, storage_conditions, allergens_json,
      safety_checklist_confirmed, pickup_address, city, contact_phone,
      notes, image_url, status, flagged_reason, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, NULL, ?)
  `);

  const seedDonations = [
    [
      'don_101',
      'usr_donor_1',
      'Vegetable Pulao Rice',
      'Cooked Food',
      'Vegetarian',
      40,
      40,
      'servings',
      isoOffset(-1),
      isoOffset(3.5),
      'Hot Holding (>60°C)',
      JSON.stringify(['Cashews / Tree Nuts']),
      '42 Omalur Main Road, Five Roads',
      'Salem',
      '+91 98422 41108',
      'Packed in two covered stainless gastronorm trays. Please bring insulated carriers.',
      '/src/assets/images/food_vegetable_rice_1797394786383.jpg',
      'AVAILABLE',
      isoOffset(-0.8),
    ],
    [
      'don_102',
      'usr_donor_2',
      'Wedding Banquet Surplus — Dal, Basmati Rice & Roasted Veg',
      'Cooked Food',
      'Vegan',
      150,
      50,
      'servings',
      isoOffset(-1.5),
      isoOffset(4.5),
      'Hot Holding (>60°C)',
      JSON.stringify(['None Declared']),
      '118 Junction Main Road, Fairlands (Service Gate B)',
      'Salem',
      '+91 94431 77290',
      'Prepared for 500 guests; 350 attended. Untouched buffet backup cambros kept sealed at >65°C.',
      '/src/assets/images/food_catering_curry_1797394790572.jpg',
      'PARTIALLY_RESERVED',
      isoOffset(-1.2),
    ],
    [
      'don_103',
      'usr_donor_3',
      'Assorted Sourdough Loaves, Whole Grain Rolls & Croissants',
      'Bakery & Bread',
      'Vegetarian',
      45,
      45,
      'boxes',
      isoOffset(-4),
      isoOffset(7),
      'Room Temperature',
      JSON.stringify(['Wheat / Gluten', 'Dairy']),
      '14 Race Course Road',
      'Coimbatore',
      '+91 98940 31562',
      'End-of-day bake in food-grade kraft cartons. Ideal for morning shelter breakfast.',
      '/src/assets/images/food_bakery_bread_1797394791915.jpg',
      'AVAILABLE',
      isoOffset(-2),
    ],
    [
      'don_104',
      'usr_donor_1',
      'Fresh Produce Crates — Tomatoes, Carrots, Greens & Bananas',
      'Fresh Produce',
      'Vegan',
      32,
      32,
      'kg',
      isoOffset(-6),
      isoOffset(16),
      'Refrigerated (≤4°C)',
      JSON.stringify(['None Declared']),
      '42 Omalur Main Road, Five Roads',
      'Salem',
      '+91 98422 41108',
      'Surplus weekly cold-room stock before menu rotation. Crisp and ready to cook.',
      '/src/assets/images/food_produce_crates_1797394792734.jpg',
      'AVAILABLE',
      isoOffset(-3),
    ],
    [
      'don_105',
      'usr_donor_2',
      'Evening Reception Mini Idli & Sambar',
      'Cooked Food',
      'Vegetarian',
      60,
      0,
      'servings',
      isoOffset(-28),
      isoOffset(-23),
      'Hot Holding (>60°C)',
      JSON.stringify(['Mustard']),
      '118 Junction Main Road, Fairlands',
      'Salem',
      '+91 94431 77290',
      'Collected on schedule and distributed across two night shelters.',
      '/src/assets/images/food_catering_curry_1797394790572.jpg',
      'COMPLETED',
      isoOffset(-27),
    ],
    [
      'don_106',
      'usr_donor_3',
      'Chilled Sandwich Platters',
      'Cooked Food',
      'Vegetarian',
      25,
      25,
      'servings',
      isoOffset(-10),
      isoOffset(-2),
      'Refrigerated (≤4°C)',
      JSON.stringify(['Wheat / Gluten', 'Dairy']),
      '14 Race Course Road',
      'Coimbatore',
      '+91 98940 31562',
      'Past collection window; flagged for safe disposal tracking.',
      '/src/assets/images/food_bakery_bread_1797394791915.jpg',
      'EXPIRED',
      isoOffset(-9),
    ],
  ];

  const insertReq = db.prepare(`
    INSERT INTO donation_requests (
      id, donation_id, donor_id, ngo_id, requested_quantity,
      expected_pickup_time, people_to_serve, message, status,
      rejection_reason, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
  `);

  const insertPickup = db.prepare(`
    INSERT INTO pickups (
      id, request_id, scheduled_date, scheduled_time, pickup_location,
      donor_contact, ngo_contact, pickup_code, status, ngo_confirmed_at, donor_confirmed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertNotif = db.prepare(`
    INSERT INTO notifications (
      id, recipient_user_id, title, message, type, read, created_at
    ) VALUES (?, ?, ?, ?, ?, 0, ?)
  `);

  db.exec('BEGIN');
  try {
    for (const row of seedUsers) {
      insertUser.run(...row);
    }
    for (const row of seedDonations) {
      insertDonation.run(...row);
    }

    insertReq.run(
      'req_201',
      'don_102',
      'usr_donor_2',
      'usr_ngo_1',
      100,
      'Today, 07:30 PM',
      100,
      'Our community van has insulated cambros and can reach Service Gate B in 20 minutes.',
      'APPROVED',
      isoOffset(-0.9),
      isoOffset(-0.5)
    );
    insertPickup.run(
      'pck_201',
      'req_201',
      new Date().toISOString().slice(0, 10),
      '07:30 PM',
      '118 Junction Main Road, Fairlands (Service Gate B), Salem',
      '+91 94431 77290',
      '+91 97894 55310',
      'FB-8421',
      'SCHEDULED',
      null,
      null
    );

    insertReq.run(
      'req_202',
      'don_101',
      'usr_donor_1',
      'usr_ngo_1',
      30,
      'Today, 08:15 PM',
      30,
      'Requesting 30 servings for our Hasthampatti evening shelter meal.',
      'PENDING',
      isoOffset(-0.3),
      isoOffset(-0.3)
    );

    insertReq.run(
      'req_203',
      'don_105',
      'usr_donor_2',
      'usr_ngo_1',
      60,
      'Yesterday, 09:00 PM',
      60,
      'Full batch requested for Salem Railway Station night outreach.',
      'COMPLETED',
      isoOffset(-26),
      isoOffset(-23.8)
    );
    insertPickup.run(
      'pck_203',
      'req_203',
      new Date(Date.now() - 86400000).toISOString().slice(0, 10),
      '09:00 PM',
      '118 Junction Main Road, Fairlands, Salem',
      '+91 94431 77290',
      '+91 97894 55310',
      'FB-5190',
      'COLLECTED',
      isoOffset(-24),
      isoOffset(-23.8)
    );

    insertNotif.run(
      'notif_1',
      'usr_donor_1',
      'New Food Donation Request',
      'You have received a new food donation request from Hope Harbor Trust (30 servings of Vegetable Pulao Rice).',
      'REQUEST_RECEIVED',
      isoOffset(-0.3)
    );
    insertNotif.run(
      'notif_2',
      'usr_ngo_1',
      'Pickup Approved — Code FB-8421',
      'Sri Lakshmi Marriage Hall approved 100 servings of Wedding Banquet Surplus. Pickup scheduled for 07:30 PM.',
      'REQUEST_APPROVED',
      isoOffset(-0.5)
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function resetNonAdminData(): void {
  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM notifications;');
    db.exec('DELETE FROM pickups;');
    db.exec('DELETE FROM donation_requests;');
    db.exec('DELETE FROM donations;');
    db.exec("DELETE FROM users WHERE role != 'ADMIN';");
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  // Re-seed non-admin rows cleanly
  const countNonAdmin = db
    .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role != 'ADMIN'")
    .get() as { cnt: number };
  if (countNonAdmin.cnt === 0) {
    // Save existing admin rows if any, then run seedInitialData safely with INSERT OR IGNORE
    seedInitialData();
  }
}
