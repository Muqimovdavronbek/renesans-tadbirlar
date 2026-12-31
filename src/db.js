"use strict";

const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const { generateCertificatePdf } = require("./pdf");

const DATA_ROOT = process.env.DATA_ROOT ? path.resolve(process.env.DATA_ROOT) : "";
const DATA_DIR = DATA_ROOT ? path.join(DATA_ROOT, "data") : path.join(__dirname, "..", "data");
const UPLOADS_DIR = DATA_ROOT ? path.join(DATA_ROOT, "uploads") : path.join(__dirname, "..", "uploads");
const DB_PATH = path.join(DATA_DIR, "renesans.db");

const UNIVERSITIES = [
  "Renesans ta’lim universiteti",
  "Toshkent axborot texnologiyalari universiteti",
  "O‘zbekiston Milliy universiteti",
  "Toshkent davlat iqtisodiyot universiteti"
];

const DEFAULT_SETTINGS = {
  theme: "light",
  defaultView: "grid",
  ownUniversity: false,
  reducedMotion: false
};

function tashkentDay(offsetDays = 0) {
  const d = new Date(Date.now() + (offsetDays * 24 + 5) * 3600000);
  return d.toISOString().slice(0, 10);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, keyHex] = stored.split(":");
  const derived = crypto.scryptSync(password, salt, 64);
  const key = Buffer.from(keyHex, "hex");
  return key.length === derived.length && crypto.timingSafeEqual(derived, key);
}

function uid(prefix) {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}

function makeTicketCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let part = "";
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) part += chars[bytes[i] % chars.length];
  return `RNS-${part.slice(0, 3)}-${part.slice(3)}`;
}

function makeVerifyCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let part = "";
  const bytes = crypto.randomBytes(8);
  for (let i = 0; i < 8; i++) part += chars[bytes[i] % chars.length];
  return `NB26-${part.slice(0, 4)}-${part.slice(4)}`;
}

function ensureColumn(db, table, col, ddl) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
  if (!cols.includes(col)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${ddl}`);
  }
}

function initDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  for (const sub of ["orders", "evidence", "covers", "faces", "gallery"]) {
    fs.mkdirSync(path.join(UPLOADS_DIR, sub), { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      login TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student','organizer','tutor','admin')),
      kind TEXT NOT NULL DEFAULT 'student',
      group_name TEXT NOT NULL DEFAULT '',
      university TEXT NOT NULL,
      telegram TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      settings_json TEXT NOT NULL DEFAULT '{}',
      face_photo_url TEXT NOT NULL DEFAULT '',
      face_descriptor_json TEXT NOT NULL DEFAULT '',
      face_enrolled_at TEXT NOT NULL DEFAULT '',
      requested_role TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      csrf TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      location TEXT NOT NULL,
      university TEXT NOT NULL,
      scope TEXT NOT NULL CHECK(scope IN ('internal','inter')),
      capacity INTEGER NOT NULL,
      order_needed INTEGER NOT NULL DEFAULT 0,
      team_enabled INTEGER NOT NULL DEFAULT 0,
      team_max_size INTEGER NOT NULL DEFAULT 4,
      target_groups TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      organizer TEXT NOT NULL,
      organizer_type TEXT NOT NULL,
      owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      status TEXT NOT NULL CHECK(status IN ('approved','pending','rejected')),
      review_note TEXT NOT NULL DEFAULT '',
      reviewed_by TEXT NOT NULL DEFAULT '',
      reviewed_at TEXT NOT NULL DEFAULT '',
      cover_url TEXT NOT NULL DEFAULT '',
      submitted_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      student_id TEXT NOT NULL,
      group_name TEXT NOT NULL DEFAULT '',
      university TEXT NOT NULL,
      participant_type TEXT NOT NULL DEFAULT 'Talaba',
      needs_document INTEGER NOT NULL DEFAULT 0,
      team_name TEXT NOT NULL DEFAULT '',
      team_members TEXT NOT NULL DEFAULT '',
      code TEXT UNIQUE NOT NULL,
      verify_code TEXT UNIQUE NOT NULL,
      attended INTEGER NOT NULL DEFAULT 0,
      checked_at TEXT,
      ai_verified INTEGER NOT NULL DEFAULT 0,
      ai_confidence INTEGER NOT NULL DEFAULT 0,
      ai_photo_url TEXT NOT NULL DEFAULT '',
      used_at TEXT,
      redeemed_by TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(event_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS waitlist (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      needs_document INTEGER NOT NULL DEFAULT 0,
      team_name TEXT NOT NULL DEFAULT '',
      team_members TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      UNIQUE(event_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      event_id TEXT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
      number TEXT NOT NULL,
      date TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_name TEXT NOT NULL,
      uploaded_by TEXT NOT NULL,
      uploaded_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS evidence (
      id TEXT PRIMARY KEY,
      registration_id TEXT NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mime_type TEXT NOT NULL,
      file_path TEXT NOT NULL,
      note TEXT NOT NULL,
      ai_verified INTEGER NOT NULL DEFAULT 0,
      ai_confidence INTEGER NOT NULL DEFAULT 0,
      source_photo_id TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS event_photos (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      uploader_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      uploader_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      faces_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS photo_faces (
      id TEXT PRIMARY KEY,
      photo_id TEXT NOT NULL REFERENCES event_photos(id) ON DELETE CASCADE,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      box_json TEXT NOT NULL,
      descriptor_json TEXT NOT NULL,
      matched_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      confidence INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'unmatched' CHECK(status IN ('unmatched','ai_matched','confirmed','rejected')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_events (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY(user_id, event_id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_name TEXT NOT NULL,
      user_role TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      UNIQUE(event_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind TEXT NOT NULL DEFAULT 'info',
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link TEXT NOT NULL DEFAULT '#events',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  // Safe migrations for existing DB files
  ensureColumn(db, "users", "face_photo_url", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "users", "face_descriptor_json", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "users", "face_enrolled_at", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "users", "requested_role", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "events", "target_groups", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "registrations", "ai_verified", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "registrations", "ai_confidence", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "registrations", "ai_photo_url", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "evidence", "ai_verified", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "evidence", "ai_confidence", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "evidence", "source_photo_id", "TEXT NOT NULL DEFAULT ''");

  const userCount = db.prepare("SELECT COUNT(*) as c FROM users").get().c;
  if (userCount === 0) {
    seedDatabase(db);
  }
  return db;
}

function seedDatabase(db) {
  const now = new Date().toISOString();
  const adminPass = hashPassword("Renesans2026!");
  const staffPass = hashPassword("Renesans2026!");

  const insertUser = db.prepare(`
    INSERT INTO users (id, login, password_hash, name, role, kind, group_name, university, telegram, bio, settings_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const coreUsers = [
    ["ADM-2026-01", "admin", adminPass, "Dilnoza Alimova", "admin", "admin", "Yoshlar bilan ishlash bo‘limi", UNIVERSITIES[0], "@dilnoza_renesans", "Universitet tadbirlar va hujjatlar mas’uli.", JSON.stringify(DEFAULT_SETTINGS), now],
    ["TUT-2026-01", "tutor", staffPass, "Jasur Toshmatov", "tutor", "tutor", "Axborot texnologiyalari kafedrasi", UNIVERSITIES[0], "@jasur_tutor", "1- va 2-kurs guruhlari tyutori.", JSON.stringify(DEFAULT_SETTINGS), now],
    ["ORG-2026-01", "organizer", staffPass, "Madina Rustamova", "organizer", "organizer", "Renesans IT klubi", UNIVERSITIES[0], "@madina_itclub", "Talabalar IT klubi koordinatori.", JSON.stringify(DEFAULT_SETTINGS), now],
    ["ST-2026-001", "student", staffPass, "Azizbek Karimov", "student", "student", "KI-21", UNIVERSITIES[0], "@azizbek_dev", "Sun’iy intellekt va hackathon ishqibozi.", JSON.stringify(DEFAULT_SETTINGS), now]
  ];

  const communityStudents = [
    ["ST-2026-002", "sardor", staffPass, "Sardorbek Xolmatov", "student", "student", "DI-22", UNIVERSITIES[0], "@sardor_x", "", JSON.stringify(DEFAULT_SETTINGS), now],
    ["ST-2026-003", "nilufar", staffPass, "Nilufar Saidova", "student", "student", "MK-23", UNIVERSITIES[0], "@nilufar_s", "", JSON.stringify(DEFAULT_SETTINGS), now],
    ["ST-2026-004", "bekzod", staffPass, "Bekzod Yo‘ldoshev", "student", "student", "AT-201", UNIVERSITIES[1], "@bekzod_tuit", "", JSON.stringify(DEFAULT_SETTINGS), now],
    ["ST-2026-005", "sevinch", staffPass, "Sevinch Abdullayeva", "student", "student", "PM-19", UNIVERSITIES[2], "@sevinch_nuu", "", JSON.stringify(DEFAULT_SETTINGS), now],
    ["ST-2026-006", "javohir", staffPass, "Javohir Qodirov", "student", "student", "IQ-24", UNIVERSITIES[3], "@javohir_tsue", "", JSON.stringify(DEFAULT_SETTINGS), now],
    ["ST-2026-007", "malika", staffPass, "Malika Tursunova", "student", "student", "KI-21", UNIVERSITIES[0], "@malika_t", "", JSON.stringify(DEFAULT_SETTINGS), now],
    ["ST-2026-008", "shohruh", staffPass, "Shohruh Mirzayev", "student", "student", "DI-22", UNIVERSITIES[0], "@shohruh_m", "", JSON.stringify(DEFAULT_SETTINGS), now],
    ["ST-2026-009", "gulnoza", staffPass, "Gulnoza Rahmonova", "student", "student", "AT-202", UNIVERSITIES[1], "@gulnoza_r", "", JSON.stringify(DEFAULT_SETTINGS), now]
  ];

  for (const u of [...coreUsers, ...communityStudents]) insertUser.run(...u);

  const insertEvent = db.prepare(`
    INSERT INTO events (id, title, category, date, time, end_time, location, university, scope, capacity, order_needed, team_enabled, team_max_size, target_groups, description, organizer, organizer_type, owner_id, status, review_note, reviewed_by, reviewed_at, cover_url, submitted_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const submitted = tashkentDay(-12) + "T10:00:00+05:00";
  const events = [
    ["e1", "Renesans Hackathon 2026", "tech", tashkentDay(2), "09:00", "18:00", "Innovatsiyalar markazi, 1-qavat", UNIVERSITIES[0], "inter", 60, 1, 1, 4, "KI-21, DI-22, AT-201",
      "G‘oyangizni ishlaydigan loyihaga aylantiring! Turli universitetlardan kelgan talabalar bilan jamoa tuzing, haqiqiy muammolarga raqamli yechim yarating va loyihangizni mentorlar oldida himoya qiling.\n\nYo‘nalishlar: ta’lim texnologiyalari, sun’iy intellekt va ijtimoiy loyihalar. Jamoaviy (4 kishigacha) yoki yakka qatnashish mumkin.",
      "Renesans IT klubi", "Tashkilotchi", "ORG-2026-01", "approved", "A’lo tashabbus! Barcha texnik jihozlar tasdiqlandi.", "Dilnoza Alimova", tashkentDay(-10) + "T14:00:00+05:00", "assets/hackathon.webp", submitted, now],

    ["e2", "Zakovat: bilimlar maydoni", "culture", tashkentDay(-4), "15:00", "17:00", "Bosh bino, majlislar zali", UNIVERSITIES[0], "internal", 50, 1, 1, 6, "KI-21, DI-22, MK-23",
      "Bilim, mantiq va jamoaviy fikrlash bir maydonda! Do‘stlaringiz bilan qatnashing, yangi insonlar bilan tanishing va bilimlaringizni sinovdan o‘tkazing.\n\nHar bir jamoa 6 nafargacha ishtirokchidan iborat bo‘lishi mumkin.",
      "Renesans Zakovat klubi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-9) + "T11:00:00+05:00", "assets/quiz.webp", submitted, now],

    ["e3", "Sun’iy intellekt: bugun va ertaga", "science", tashkentDay(-2), "10:00", "12:00", "Konferensiyalar zali, A bino", UNIVERSITIES[1], "inter", 80, 1, 0, 1, "Barcha guruhlar",
      "Sun’iy intellekt ta’lim va kasblarni qanday o‘zgartirmoqda? Mutaxassislar bilan ochiq muloqot, amaliy misollar va talabalar uchun savol-javob sessiyasi.",
      "Jasur Toshmatov", "Tyutor", "TUT-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-8) + "T12:00:00+05:00", "assets/science.webp", submitted, now],

    ["e4", "Yashil kampus — birga ekamiz", "volunteer", tashkentDay(3), "10:00", "13:00", "Universitet bog‘i", UNIVERSITIES[0], "internal", 40, 0, 0, 1, "1- va 2-kurslar",
      "Kampusimizni yanada yashil qilamiz! Daraxt ekish, hududni obodonlashtirish va tabiatga mehr ulashish uchun birlashamiz.",
      "Renesans volontyorlar jamoasi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-7) + "T10:00:00+05:00", "assets/volunteers.webp", submitted, now],

    ["e5", "Kampus kubogi: shaxmat", "sport", tashkentDay(4), "14:00", "17:00", "Talabalar sport markazi", UNIVERSITIES[2], "inter", 6, 0, 0, 1, "Barcha guruhlar",
      "Universitetlararo shaxmat turnirida kuchingizni sinab ko‘ring. Joylar soni cheklangan — band bo‘lsa kutish ro‘yxatiga yozilishingiz mumkin.",
      "Universitet sport klubi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-6) + "T16:00:00+05:00", "assets/chess.webp", submitted, now],

    ["e6", "Musiqa va ilhom oqshomi", "culture", tashkentDay(5), "17:00", "19:30", "Madaniyat saroyi, katta sahna", UNIVERSITIES[0], "internal", 120, 0, 0, 1, "Barcha fakultetlar",
      "Jonli musiqa, she’riyat va talabalarning ijodiy chiqishlari. Kundalik darslardan so‘ng hamjamiyatimiz bilan iliq oqshomni birga o‘tkazing.",
      "Talabalar ijodiy kengashi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-5) + "T15:00:00+05:00", "assets/music.webp", submitted, now],

    ["e7", "IT karyera: birinchi qadam", "tech", tashkentDay(7), "11:00", "13:00", "Karyera markazi, 204-xona", UNIVERSITIES[3], "inter", 50, 1, 0, 1, "3- va 4-kurslar",
      "Birinchi amaliyot, kuchli CV/portfolio va texnik suhbatga tayyorgarlik haqida amaliy uchrashuv.",
      "Jasur Toshmatov", "Tyutor", "TUT-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-4) + "T09:00:00+05:00", "assets/hackathon.webp", submitted, now],

    ["e8", "Ilmiy g‘oyalar forumi", "science", tashkentDay(9), "09:00", "14:00", "Ilmiy kutubxona, 2-qavat", UNIVERSITIES[2], "inter", 90, 1, 1, 3, "Magistratura va bakalavr",
      "Talabalar ilmiy loyihalari taqdimoti, ustozlardan maslahat va hamkorlik uchun yangi imkoniyatlar.",
      "Yosh olimlar kengashi", "Ustoz", "TUT-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-3) + "T13:00:00+05:00", "assets/science.webp", submitted, now],

    ["p1", "Talabalar startap kuni", "tech", tashkentDay(11), "10:00", "16:00", "Innovatsiyalar markazi, 2-qavat", UNIVERSITIES[0], "inter", 80, 1, 1, 4, "KI-21, DI-22",
      "Talabalar o‘z startap g‘oyalarini investorlar va mentorlar oldida taqdim etadi. Prototip namoyishi va grant imkoniyati.",
      "Madina Rustamova", "Tashkilotchi", "ORG-2026-01", "pending", "", "", "", "assets/hackathon.webp", tashkentDay(-1) + "T11:30:00+05:00", now],

    ["p2", "Kitobxonlar uchrashuvi (Tyutor arizasi)", "culture", tashkentDay(13), "15:00", "17:00", "Universitet kutubxonasi", UNIVERSITIES[0], "internal", 35, 1, 0, 1, "KI-21, KI-22, MK-23",
      "Tyutor tashabbusi: talabalar bilan o‘qilgan eng yaxshi badiiy va ilmiy-ommabop kitoblar muhokamasi hamda kitob almashish tadbiri.",
      "Jasur Toshmatov", "Tyutor", "TUT-2026-01", "pending", "", "", "", "assets/quiz.webp", tashkentDay(-1) + "T16:15:00+05:00", now]
  ];

  for (const e of events) insertEvent.run(...e);

  const insertReg = db.prepare(`
    INSERT INTO registrations (id, event_id, user_id, name, student_id, group_name, university, participant_type, needs_document, team_name, team_members, code, verify_code, attended, checked_at, ai_verified, ai_confidence, ai_photo_url, used_at, redeemed_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const regs = [
    ["r-1", "e2", "ST-2026-001", "Azizbek Karimov", "ST-2026-001", "KI-21", UNIVERSITIES[0], "Talaba", 1, "Renesans Ziyolilari", "Sardorbek X., Malika T.", "RNS-ZKV-101", "NB26-ZKV1-0001", 1, tashkentDay(-4) + "T15:05:00+05:00", 0, 0, "", null, null, tashkentDay(-8) + "T10:00:00+05:00"],
    ["r-2", "e3", "ST-2026-001", "Azizbek Karimov", "ST-2026-001", "KI-21", UNIVERSITIES[0], "Talaba", 1, "", "", "RNS-AIS-102", "NB26-AIS2-0002", 1, tashkentDay(-2) + "T10:08:00+05:00", 0, 0, "", null, null, tashkentDay(-7) + "T12:00:00+05:00"],
    ["r-3", "e1", "ST-2026-001", "Azizbek Karimov", "ST-2026-001", "KI-21", UNIVERSITIES[0], "Talaba", 1, "NeuralUz", "Azizbek K., Sardorbek X., Malika T.", "RNS-HCK-103", "NB26-HCK3-0003", 0, null, 0, 0, "", null, null, tashkentDay(-3) + "T09:15:00+05:00"],

    ["r-4", "e1", "ST-2026-002", "Sardorbek Xolmatov", "ST-2026-002", "DI-22", UNIVERSITIES[0], "Talaba", 1, "NeuralUz", "Azizbek K., Malika T.", "RNS-HCK-104", "NB26-HCK4-0004", 0, null, 0, 0, "", null, null, tashkentDay(-3) + "T09:20:00+05:00"],
    ["r-5", "e1", "ST-2026-004", "Bekzod Yo‘ldoshev", "ST-2026-004", "AT-201", UNIVERSITIES[1], "Talaba", 1, "CodeStorm", "Bekzod Y., Gulnoza R.", "RNS-HCK-105", "NB26-HCK5-0005", 0, null, 0, 0, "", null, null, tashkentDay(-3) + "T11:40:00+05:00"],
    ["r-6", "e1", "ST-2026-005", "Sevinch Abdullayeva", "ST-2026-005", "PM-19", UNIVERSITIES[2], "Talaba", 0, "EduPulse", "Sevinch A.", "RNS-HCK-106", "NB26-HCK6-0006", 0, null, 0, 0, "", null, null, tashkentDay(-2) + "T14:10:00+05:00"],
    ["r-7", "e1", "ST-2026-007", "Malika Tursunova", "ST-2026-007", "KI-21", UNIVERSITIES[0], "Talaba", 1, "NeuralUz", "Azizbek K., Sardorbek X.", "RNS-HCK-107", "NB26-HCK7-0007", 0, null, 0, 0, "", null, null, tashkentDay(-2) + "T16:00:00+05:00"],

    ["r-8", "e2", "ST-2026-002", "Sardorbek Xolmatov", "ST-2026-002", "DI-22", UNIVERSITIES[0], "Talaba", 1, "Renesans Ziyolilari", "", "RNS-ZKV-108", "NB26-ZKV8-0008", 1, tashkentDay(-4) + "T15:06:00+05:00", 0, 0, "", null, null, tashkentDay(-8) + "T11:00:00+05:00"],
    ["r-9", "e2", "ST-2026-003", "Nilufar Saidova", "ST-2026-003", "MK-23", UNIVERSITIES[0], "Talaba", 0, "Intellekt", "", "RNS-ZKV-109", "NB26-ZKV9-0009", 1, tashkentDay(-4) + "T15:09:00+05:00", 0, 0, "", null, null, tashkentDay(-8) + "T11:30:00+05:00"],
    ["r-10", "e2", "ST-2026-007", "Malika Tursunova", "ST-2026-007", "KI-21", UNIVERSITIES[0], "Talaba", 1, "Renesans Ziyolilari", "", "RNS-ZKV-110", "NB26-ZKV0-0010", 1, tashkentDay(-4) + "T15:11:00+05:00", 0, 0, "", null, null, tashkentDay(-8) + "T12:00:00+05:00"],
    ["r-11", "e3", "ST-2026-004", "Bekzod Yo‘ldoshev", "ST-2026-004", "AT-201", UNIVERSITIES[1], "Talaba", 1, "", "", "RNS-AIS-111", "NB26-AIS1-0011", 1, tashkentDay(-2) + "T10:12:00+05:00", 0, 0, "", null, null, tashkentDay(-7) + "T14:00:00+05:00"],
    ["r-12", "e3", "ST-2026-009", "Gulnoza Rahmonova", "ST-2026-009", "AT-202", UNIVERSITIES[1], "Talaba", 0, "", "", "RNS-AIS-112", "NB26-AIS2-0012", 1, tashkentDay(-2) + "T10:15:00+05:00", 0, 0, "", null, null, tashkentDay(-7) + "T15:00:00+05:00"],

    ["r-13", "e5", "ST-2026-002", "Sardorbek Xolmatov", "ST-2026-002", "DI-22", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-CHS-201", "NB26-CHS1-0201", 0, null, 0, 0, "", null, null, tashkentDay(-4) + "T10:00:00+05:00"],
    ["r-14", "e5", "ST-2026-003", "Nilufar Saidova", "ST-2026-003", "MK-23", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-CHS-202", "NB26-CHS2-0202", 0, null, 0, 0, "", null, null, tashkentDay(-4) + "T10:10:00+05:00"],
    ["r-15", "e5", "ST-2026-004", "Bekzod Yo‘ldoshev", "ST-2026-004", "AT-201", UNIVERSITIES[1], "Talaba", 0, "", "", "RNS-CHS-203", "NB26-CHS3-0203", 0, null, 0, 0, "", null, null, tashkentDay(-4) + "T10:20:00+05:00"],
    ["r-16", "e5", "ST-2026-005", "Sevinch Abdullayeva", "ST-2026-005", "PM-19", UNIVERSITIES[2], "Talaba", 0, "", "", "RNS-CHS-204", "NB26-CHS4-0204", 0, null, 0, 0, "", null, null, tashkentDay(-4) + "T10:30:00+05:00"],
    ["r-17", "e5", "ST-2026-006", "Javohir Qodirov", "ST-2026-006", "IQ-24", UNIVERSITIES[3], "Talaba", 0, "", "", "RNS-CHS-205", "NB26-CHS5-0205", 0, null, 0, 0, "", null, null, tashkentDay(-4) + "T10:40:00+05:00"],
    ["r-18", "e5", "ST-2026-008", "Shohruh Mirzayev", "ST-2026-008", "DI-22", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-CHS-206", "NB26-CHS6-0206", 0, null, 0, 0, "", null, null, tashkentDay(-4) + "T10:50:00+05:00"],

    ["r-19", "e4", "ST-2026-003", "Nilufar Saidova", "ST-2026-003", "MK-23", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-VOL-301", "NB26-VOL1-0301", 0, null, 0, 0, "", null, null, tashkentDay(-2) + "T09:00:00+05:00"],
    ["r-20", "e4", "ST-2026-007", "Malika Tursunova", "ST-2026-007", "KI-21", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-VOL-302", "NB26-VOL2-0302", 0, null, 0, 0, "", null, null, tashkentDay(-2) + "T09:30:00+05:00"],
    ["r-21", "e6", "ST-2026-002", "Sardorbek Xolmatov", "ST-2026-002", "DI-22", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-MUS-401", "NB26-MUS1-0401", 0, null, 0, 0, "", null, null, tashkentDay(-1) + "T14:00:00+05:00"],
    ["r-22", "e7", "ST-2026-006", "Javohir Qodirov", "ST-2026-006", "IQ-24", UNIVERSITIES[3], "Talaba", 1, "", "", "RNS-KAR-501", "NB26-KAR1-0501", 0, null, 0, 0, "", null, null, tashkentDay(-1) + "T15:00:00+05:00"]
  ];

  for (const r of regs) insertReg.run(...r);

  const sampleOrderPath = path.join(UPLOADS_DIR, "orders", "order-e2-142T.pdf");
  const orderPdfBuffer = generateCertificatePdf({
    studentName: "Universitet buyrug'i (Umumiy ro'yxat)",
    studentId: "BUYRUQ-142-T",
    studentGroup: "Barcha ishtirokchilar",
    university: UNIVERSITIES[0],
    eventTitle: "Zakovat: bilimlar maydoni",
    eventDate: tashkentDay(-4),
    eventTime: "15:00",
    eventEndTime: "17:00",
    eventLocation: "Bosh bino, majlislar zali",
    orderNumber: "142-T",
    orderDate: tashkentDay(-5),
    verifyCode: "ORDER-142-T-2026",
    checkedAt: tashkentDay(-5) + "T16:00:00+05:00",
    ticketCode: "OFFICIAL-ORDER"
  });
  fs.writeFileSync(sampleOrderPath, orderPdfBuffer);

  db.prepare(`
    INSERT INTO orders (event_id, number, date, file_path, file_name, uploaded_by, uploaded_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run("e2", "142-T", tashkentDay(-5), "orders/order-e2-142T.pdf", "Renesans-buyruq-142-T.pdf", "Dilnoza Alimova", tashkentDay(-5) + "T16:30:00+05:00");

  db.prepare("INSERT INTO saved_events (user_id, event_id, created_at) VALUES (?, ?, ?)").run("ST-2026-001", "e4", now);
  db.prepare("INSERT INTO saved_events (user_id, event_id, created_at) VALUES (?, ?, ?)").run("ST-2026-001", "e6", now);

  const insertComment = db.prepare(`
    INSERT INTO comments (id, event_id, user_id, user_name, user_role, body, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertComment.run("c-1", "e1", "ST-2026-004", "Bekzod Yo‘ldoshev", "student", "Salom! Jamoa 3 kishidan iborat bo‘lsa ham qatnashsa bo‘ladimi?", tashkentDay(-2) + "T12:15:00+05:00");
  insertComment.run("c-2", "e1", "ORG-2026-01", "Madina Rustamova", "organizer", "Albatta! 2 dan 4 nafargacha bo‘lgan jamoalar bemalol ro‘yxatdan o‘tishi mumkin.", tashkentDay(-2) + "T12:40:00+05:00");

  const insertReview = db.prepare(`
    INSERT INTO reviews (id, event_id, user_id, user_name, rating, comment, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertReview.run("rev-1", "e2", "ST-2026-002", "Sardorbek Xolmatov", 5, "Savollar juda mantiqiy va qiziqarli tuzilgan, tashkilotchilarga rahmat!", tashkentDay(-3) + "T18:00:00+05:00");
  insertReview.run("rev-2", "e2", "ST-2026-003", "Nilufar Saidova", 5, "Ajoyib muhit bo‘ldi, keyingi turini kutamiz.", tashkentDay(-3) + "T19:20:00+05:00");
  insertReview.run("rev-3", "e3", "ST-2026-004", "Bekzod Yo‘ldoshev", 4, "Amaliy AI misollari juda foydali bo‘ldi.", tashkentDay(-1) + "T14:00:00+05:00");

  db.prepare(`
    INSERT INTO announcements (id, event_id, author_id, author_name, title, body, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run("ann-1", "e1", "ORG-2026-01", "Madina Rustamova", "Ro‘yxatdan o‘tish va AI Fotogalereya eslatmasi",
    "Tadbirda suratga tushing! Rasmlaringizni umumiy galereyaga yuklasangiz, AI boshqa do‘stlaringizni ham avtomatik topib portfeliga qo‘shadi.", tashkentDay(-1) + "T17:00:00+05:00");

  const insertNotif = db.prepare(`
    INSERT INTO notifications (id, user_id, kind, title, body, link, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertNotif.run("n-1", "ST-2026-001", "success", "Shaxsiy NB PDF tayyor!", "“Zakovat: bilimlar maydoni” uchun № 142-T buyruq biriktirildi. Shtrix-kodli shaxsiy PDFni yuklab oling.", "#documents", 0, tashkentDay(-3) + "T16:40:00+05:00");
  insertNotif.run("n-2", "ST-2026-001", "info", "Siz tushgan rasmlarni topishni yoqing!", "“Rasmlar” bo‘limida o‘z suratingizni qo‘shing — boshqalar yuklagan tadbir rasmlaridan siz tushgan rasmlar avtomatik topiladi.", "#gallery", 0, tashkentDay(-1) + "T17:01:00+05:00");
  insertNotif.run("n-3", "ADM-2026-01", "warning", "2 ta yangi tadbir arizasi kutmoqda", "Tyutor va tashkilotchi yuborgan 2 ta ariza ko‘rib chiqish navbatida.", "#review", 0, tashkentDay(-1) + "T16:20:00+05:00");
  insertNotif.run("n-4", "ORG-2026-01", "success", "Tadbir tasdiqlandi", "“Renesans Hackathon 2026” tadbiringiz e’lon qilindi.", "#manage", 0, tashkentDay(-10) + "T14:05:00+05:00");
}

module.exports = {
  initDb,
  UNIVERSITIES,
  DEFAULT_SETTINGS,
  UPLOADS_DIR,
  tashkentDay,
  hashPassword,
  verifyPassword,
  uid,
  makeTicketCode,
  makeVerifyCode
};
