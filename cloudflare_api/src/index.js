import { generateCertificatePdf, generateAnnualPortfolioPdf } from "./pdf.js";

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

const VALID_CATEGORIES = new Set(["science", "tech", "culture", "sport", "volunteer"]);
const MATCH_THRESHOLD = 0.58;
const SESSION_TTL_MS = 7 * 24 * 3600 * 1000;
const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash"];

/* ---------------- CORS & RESPONSE HELPERS ---------------- */
function buildCors(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "https://muqimovdavronbek.github.io,http://localhost:3080,http://127.0.0.1:3080")
    .split(",").map(s => s.trim()).filter(Boolean);
  const ok = !origin || allowed.includes(origin) || origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:");
  return {
    "Access-Control-Allow-Origin": ok ? (origin || "*") : allowed[0],
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-CSRF-Token",
    "Access-Control-Max-Age": "86400"
  };
}

function sendJson(data, status, cors, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra }
  });
}

function sendError(status, message, cors) {
  return sendJson({ error: message }, status, cors);
}

/* ---------------- CRYPTO & ID HELPERS ---------------- */
function hex(buf) {
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");
}

function randHex(bytes = 16) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return hex(arr);
}

function uid(prefix) {
  return `${prefix}-${randHex(6)}`;
}

function makeCode(prefix, len, split) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let part = "";
  for (let i = 0; i < len; i++) part += chars[bytes[i] % chars.length];
  return `${prefix}-${part.slice(0, split)}-${part.slice(split)}`;
}

const makeTicketCode = () => makeCode("RNS", 6, 3);
const makeVerifyCode = () => makeCode("NB26", 8, 4);

function tashkentDay(offsetDays = 0) {
  return new Date(Date.now() + (offsetDays * 24 + 5) * 3600000).toISOString().slice(0, 10);
}

async function hashPassword(password) {
  const salt = randHex(16);
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode(salt), iterations: 50000, hash: "SHA-256" }, key, 256);
  return `pbkdf2:${salt}:${hex(bits)}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith("pbkdf2:")) return false;
  const [, salt, expected] = stored.split(":");
  if (!salt || !expected) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode(salt), iterations: 50000, hash: "SHA-256" }, key, 256);
  const actual = hex(bits);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

function normalizeSettings(raw) {
  let src = raw;
  if (typeof raw === "string") { try { src = JSON.parse(raw); } catch { src = {}; } }
  if (!src || typeof src !== "object") src = {};
  return {
    theme: ["light", "dark", "system"].includes(src.theme) ? src.theme : "light",
    defaultView: ["grid", "list"].includes(src.defaultView) ? src.defaultView : "grid",
    ownUniversity: Boolean(src.ownUniversity),
    reducedMotion: Boolean(src.reducedMotion)
  };
}

function eventEnded(ev) {
  const endMs = new Date(`${ev.date}T${ev.end_time}:00+05:00`).getTime();
  return Number.isFinite(endMs) && endMs < Date.now();
}

function bytesToBase64(bytes) {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/* ---------------- 128-D FACE MATCHING ---------------- */
function parseDescriptor(raw) {
  let arr = raw;
  if (typeof raw === "string") { try { arr = JSON.parse(raw); } catch { return null; } }
  if (!Array.isArray(arr) || arr.length !== 128) return null;
  const out = new Float32Array(128);
  for (let i = 0; i < 128; i++) {
    const v = Number(arr[i]);
    if (!Number.isFinite(v)) return null;
    out[i] = v;
  }
  return out;
}

function euclideanDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < 128; i++) { const d = a[i] - b[i]; sum += d * d; }
  return Math.sqrt(sum);
}

function distanceToConfidence(dist) {
  if (dist >= 0.85) return 0;
  return Math.max(0, Math.min(100, Math.round((1 - dist / 0.85) * 100)));
}

function findBestUserMatch(faceDesc, enrolled) {
  let best = null;
  for (const u of enrolled) {
    const dist = euclideanDistance(faceDesc, u.descriptor);
    if (dist <= MATCH_THRESHOLD && (!best || dist < best.distance)) {
      best = { userId: u.id, userName: u.name, distance: dist, confidence: distanceToConfidence(dist) };
    }
  }
  return best;
}

function sanitizeBox(raw) {
  const x = Math.max(0, Math.min(1, Number(raw?.x ?? 0)));
  const y = Math.max(0, Math.min(1, Number(raw?.y ?? 0)));
  const w = Math.max(0.02, Math.min(1 - x, Number(raw?.w ?? 0.2)));
  const h = Math.max(0.02, Math.min(1 - y, Number(raw?.h ?? 0.2)));
  return { x: Number(x.toFixed(4)), y: Number(y.toFixed(4)), w: Number(w.toFixed(4)), h: Number(h.toFixed(4)) };
}

/* ---------------- GEMINI API HELPER ---------------- */
async function callGemini(apiKey, { systemPrompt = "", contents, maxOutputTokens = 900, responseMimeType = "" }) {
  let lastStatus = 502;
  let lastErr = "Gemini javob bermadi";
  for (const model of GEMINI_MODELS) {
    try {
      const generationConfig = { maxOutputTokens };
      if (responseMimeType) generationConfig.responseMimeType = responseMimeType;
      const body = { contents, generationConfig };
      if (systemPrompt) body.systemInstruction = { parts: [{ text: systemPrompt }] };

      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        const data = await res.json();
        const text = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("\n").trim();
        if (text) return { ok: true, text, model };
      } else {
        lastStatus = res.status;
        const j = await res.json().catch(() => null);
        lastErr = j?.error?.message || `HTTP ${res.status}`;
        if (res.status === 401 || res.status === 403) break;
      }
    } catch (e) {
      lastErr = e instanceof Error ? e.message : "Tarmoq xatosi";
    }
  }
  return { ok: false, status: lastStatus, error: lastErr };
}

/* ---------------- D1 SEEDING ---------------- */
let seededChecked = false;
async function ensureSeeded(db) {
  if (seededChecked) return;
  const row = await db.prepare("SELECT COUNT(*) as c FROM users").first();
  if (row && Number(row.c) > 0) { seededChecked = true; return; }

  const now = new Date().toISOString();
  const submitted = tashkentDay(-12) + "T10:00:00+05:00";
  const passHash = await hashPassword("Renesans2026!");
  const defSettings = JSON.stringify(DEFAULT_SETTINGS);

  const users = [
    ["ADM-2026-01", "admin", passHash, "Dilnoza Alimova", "admin", "admin", "Yoshlar bilan ishlash bo‘limi", UNIVERSITIES[0], "@dilnoza_renesans", "Universitet tadbirlar va hujjatlar mas’uli.", defSettings, now],
    ["TUT-2026-01", "tutor", passHash, "Jasur Toshmatov", "tutor", "tutor", "Axborot texnologiyalari kafedrasi", UNIVERSITIES[0], "@jasur_tutor", "1- va 2-kurs guruhlari tyutori.", defSettings, now],
    ["ORG-2026-01", "organizer", passHash, "Madina Rustamova", "organizer", "organizer", "Renesans IT klubi", UNIVERSITIES[0], "@madina_itclub", "Talabalar IT klubi koordinatori.", defSettings, now],
    ["ST-2026-001", "student", passHash, "Azizbek Karimov", "student", "student", "KI-21", UNIVERSITIES[0], "@azizbek_dev", "Sun’iy intellekt va hackathon ishqibozi.", defSettings, now],
    ["ST-2026-002", "sardor", passHash, "Sardorbek Xolmatov", "student", "student", "DI-22", UNIVERSITIES[0], "@sardor_x", "", defSettings, now],
    ["ST-2026-003", "nilufar", passHash, "Nilufar Saidova", "student", "student", "MK-23", UNIVERSITIES[0], "@nilufar_s", "", defSettings, now],
    ["ST-2026-004", "bekzod", passHash, "Bekzod Yo‘ldoshev", "student", "student", "AT-201", UNIVERSITIES[1], "@bekzod_tuit", "", defSettings, now],
    ["ST-2026-005", "sevinch", passHash, "Sevinch Abdullayeva", "student", "student", "PM-19", UNIVERSITIES[2], "@sevinch_nuu", "", defSettings, now],
    ["ST-2026-006", "javohir", passHash, "Javohir Qodirov", "student", "student", "IQ-24", UNIVERSITIES[3], "@javohir_tsue", "", defSettings, now],
    ["ST-2026-007", "malika", passHash, "Malika Tursunova", "student", "student", "KI-21", UNIVERSITIES[0], "@malika_t", "", defSettings, now],
    ["ST-2026-008", "shohruh", passHash, "Shohruh Mirzayev", "student", "student", "DI-22", UNIVERSITIES[0], "@shohruh_m", "", defSettings, now],
    ["ST-2026-009", "gulnoza", passHash, "Gulnoza Rahmonova", "student", "student", "AT-202", UNIVERSITIES[1], "@gulnoza_r", "", defSettings, now]
  ];

  const stmts = [];
  const uSql = "INSERT OR IGNORE INTO users (id, login, password_hash, name, role, kind, group_name, university, telegram, bio, settings_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
  for (const u of users) stmts.push(db.prepare(uSql).bind(...u));

  const events = [
    ["e1", "Renesans Hackathon 2026", "tech", tashkentDay(2), "09:00", "18:00", "Innovatsiyalar markazi, 1-qavat", UNIVERSITIES[0], "inter", 60, 1, 1, 4, "KI-21, DI-22, AT-201",
      "G‘oyangizni ishlaydigan loyihaga aylantiring! Turli universitetlardan kelgan talabalar bilan jamoa tuzing, haqiqiy muammolarga raqamli yechim yarating va loyihangizni mentorlar oldida himoya qiling.\n\nYo‘nalishlar: ta’lim texnologiyalari, sun’iy intellekt va ijtimoiy loyihalar.",
      "Renesans IT klubi", "Tashkilotchi", "ORG-2026-01", "approved", "A’lo tashabbus! Barcha texnik jihozlar tasdiqlandi.", "Dilnoza Alimova", tashkentDay(-10) + "T14:00:00+05:00", "assets/hackathon.webp", submitted, now],
    ["e2", "Zakovat: bilimlar maydoni", "culture", tashkentDay(-4), "15:00", "17:00", "Bosh bino, majlislar zali", UNIVERSITIES[0], "internal", 50, 1, 1, 6, "KI-21, DI-22, MK-23",
      "Bilim, mantiq va jamoaviy fikrlash bir maydonda! Do‘stlaringiz bilan qatnashing, yangi insonlar bilan tanishing va bilimlaringizni sinovdan o‘tkazing.",
      "Renesans Zakovat klubi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-9) + "T11:00:00+05:00", "assets/quiz.webp", submitted, now],
    ["e3", "Sun’iy intellekt: bugun va ertaga", "science", tashkentDay(-2), "10:00", "12:00", "Konferensiyalar zali, A bino", UNIVERSITIES[1], "inter", 80, 1, 0, 1, "Barcha guruhlar",
      "Sun’iy intellekt ta’lim va kasblarni qanday o‘zgartirmoqda? Mutaxassislar bilan ochiq muloqot va amaliy misollar.",
      "Jasur Toshmatov", "Tyutor", "TUT-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-8) + "T12:00:00+05:00", "assets/science.webp", submitted, now],
    ["e4", "Yashil kampus — birga ekamiz", "volunteer", tashkentDay(3), "10:00", "13:00", "Universitet bog‘i", UNIVERSITIES[0], "internal", 40, 0, 0, 1, "1- va 2-kurslar",
      "Kampusimizni yanada yashil qilamiz! Daraxt ekish va hududni obodonlashtirish uchun birlashamiz.",
      "Renesans volontyorlar jamoasi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-7) + "T10:00:00+05:00", "assets/volunteers.webp", submitted, now],
    ["e5", "Kampus kubogi: shaxmat", "sport", tashkentDay(4), "14:00", "17:00", "Talabalar sport markazi", UNIVERSITIES[2], "inter", 6, 0, 0, 1, "Barcha guruhlar",
      "Universitetlararo shaxmat turnirida kuchingizni sinab ko‘ring. Joylar band bo‘lsa kutish ro‘yxatiga yozilishingiz mumkin.",
      "Universitet sport klubi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-6) + "T16:00:00+05:00", "assets/chess.webp", submitted, now],
    ["e6", "Musiqa va ilhom oqshomi", "culture", tashkentDay(5), "17:00", "19:30", "Madaniyat saroyi, katta sahna", UNIVERSITIES[0], "internal", 120, 0, 0, 1, "Barcha fakultetlar",
      "Jonli musiqa, she’riyat va talabalarning ijodiy chiqishlari.",
      "Talabalar ijodiy kengashi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-5) + "T15:00:00+05:00", "assets/music.webp", submitted, now],
    ["e7", "IT karyera: birinchi qadam", "tech", tashkentDay(7), "11:00", "13:00", "Karyera markazi, 204-xona", UNIVERSITIES[3], "inter", 50, 1, 0, 1, "3- va 4-kurslar",
      "Birinchi amaliyot, kuchli CV/portfolio va texnik suhbatga tayyorgarlik haqida amaliy uchrashuv.",
      "Jasur Toshmatov", "Tyutor", "TUT-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-4) + "T09:00:00+05:00", "assets/hackathon.webp", submitted, now],
    ["e8", "Ilmiy g‘oyalar forumi", "science", tashkentDay(9), "09:00", "14:00", "Ilmiy kutubxona, 2-qavat", UNIVERSITIES[2], "inter", 90, 1, 1, 3, "Magistratura va bakalavr",
      "Talabalar ilmiy loyihalari taqdimoti va ustozlardan maslahatlar.",
      "Yosh olimlar kengashi", "Ustoz", "TUT-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-3) + "T13:00:00+05:00", "assets/science.webp", submitted, now],
    ["p1", "Talabalar startap kuni", "tech", tashkentDay(11), "10:00", "16:00", "Innovatsiyalar markazi, 2-qavat", UNIVERSITIES[0], "inter", 80, 1, 1, 4, "KI-21, DI-22",
      "Talabalar o‘z startap g‘oyalarini investorlar va mentorlar oldida taqdim etadi.",
      "Madina Rustamova", "Tashkilotchi", "ORG-2026-01", "pending", "", "", "", "assets/hackathon.webp", tashkentDay(-1) + "T11:30:00+05:00", now],
    ["p2", "Kitobxonlar uchrashuvi (Tyutor arizasi)", "culture", tashkentDay(13), "15:00", "17:00", "Universitet kutubxonasi", UNIVERSITIES[0], "internal", 35, 1, 0, 1, "KI-21, KI-22, MK-23",
      "Tyutor tashabbusi: talabalar bilan o‘qilgan eng yaxshi badiiy va ilmiy-ommabop kitoblar muhokamasi.",
      "Jasur Toshmatov", "Tyutor", "TUT-2026-01", "pending", "", "", "", "assets/quiz.webp", tashkentDay(-1) + "T16:15:00+05:00", now]
  ];
  const eSql = "INSERT OR IGNORE INTO events (id, title, category, date, time, end_time, location, university, scope, capacity, order_needed, team_enabled, team_max_size, target_groups, description, organizer, organizer_type, owner_id, status, review_note, reviewed_by, reviewed_at, cover_url, submitted_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
  for (const e of events) stmts.push(db.prepare(eSql).bind(...e));

  const regs = [
    ["r-1", "e2", "ST-2026-001", "Azizbek Karimov", "ST-2026-001", "KI-21", UNIVERSITIES[0], "Talaba", 1, "Renesans Ziyolilari", "Sardorbek X., Malika T.", "RNS-ZKV-101", "NB26-ZKV1-0001", 1, tashkentDay(-4) + "T15:05:00+05:00", tashkentDay(-8) + "T10:00:00+05:00"],
    ["r-2", "e3", "ST-2026-001", "Azizbek Karimov", "ST-2026-001", "KI-21", UNIVERSITIES[0], "Talaba", 1, "", "", "RNS-AIS-102", "NB26-AIS2-0002", 1, tashkentDay(-2) + "T10:08:00+05:00", tashkentDay(-7) + "T12:00:00+05:00"],
    ["r-3", "e1", "ST-2026-001", "Azizbek Karimov", "ST-2026-001", "KI-21", UNIVERSITIES[0], "Talaba", 1, "NeuralUz", "Azizbek K., Sardorbek X., Malika T.", "RNS-HCK-103", "NB26-HCK3-0003", 0, null, tashkentDay(-3) + "T09:15:00+05:00"],
    ["r-4", "e1", "ST-2026-002", "Sardorbek Xolmatov", "ST-2026-002", "DI-22", UNIVERSITIES[0], "Talaba", 1, "NeuralUz", "Azizbek K., Malika T.", "RNS-HCK-104", "NB26-HCK4-0004", 0, null, tashkentDay(-3) + "T09:20:00+05:00"],
    ["r-5", "e1", "ST-2026-004", "Bekzod Yo‘ldoshev", "ST-2026-004", "AT-201", UNIVERSITIES[1], "Talaba", 1, "CodeStorm", "Bekzod Y., Gulnoza R.", "RNS-HCK-105", "NB26-HCK5-0005", 0, null, tashkentDay(-3) + "T11:40:00+05:00"],
    ["r-6", "e1", "ST-2026-005", "Sevinch Abdullayeva", "ST-2026-005", "PM-19", UNIVERSITIES[2], "Talaba", 0, "EduPulse", "Sevinch A.", "RNS-HCK-106", "NB26-HCK6-0006", 0, null, tashkentDay(-2) + "T14:10:00+05:00"],
    ["r-7", "e1", "ST-2026-007", "Malika Tursunova", "ST-2026-007", "KI-21", UNIVERSITIES[0], "Talaba", 1, "NeuralUz", "Azizbek K., Sardorbek X.", "RNS-HCK-107", "NB26-HCK7-0007", 0, null, tashkentDay(-2) + "T16:00:00+05:00"],
    ["r-8", "e2", "ST-2026-002", "Sardorbek Xolmatov", "ST-2026-002", "DI-22", UNIVERSITIES[0], "Talaba", 1, "Renesans Ziyolilari", "", "RNS-ZKV-108", "NB26-ZKV8-0008", 1, tashkentDay(-4) + "T15:06:00+05:00", tashkentDay(-8) + "T11:00:00+05:00"],
    ["r-9", "e2", "ST-2026-003", "Nilufar Saidova", "ST-2026-003", "MK-23", UNIVERSITIES[0], "Talaba", 0, "Intellekt", "", "RNS-ZKV-109", "NB26-ZKV9-0009", 1, tashkentDay(-4) + "T15:09:00+05:00", tashkentDay(-8) + "T11:30:00+05:00"],
    ["r-10", "e2", "ST-2026-007", "Malika Tursunova", "ST-2026-007", "KI-21", UNIVERSITIES[0], "Talaba", 1, "Renesans Ziyolilari", "", "RNS-ZKV-110", "NB26-ZKV0-0010", 1, tashkentDay(-4) + "T15:11:00+05:00", tashkentDay(-8) + "T12:00:00+05:00"],
    ["r-11", "e3", "ST-2026-004", "Bekzod Yo‘ldoshev", "ST-2026-004", "AT-201", UNIVERSITIES[1], "Talaba", 1, "", "", "RNS-AIS-111", "NB26-AIS1-0011", 1, tashkentDay(-2) + "T10:12:00+05:00", tashkentDay(-7) + "T14:00:00+05:00"],
    ["r-12", "e3", "ST-2026-009", "Gulnoza Rahmonova", "ST-2026-009", "AT-202", UNIVERSITIES[1], "Talaba", 0, "", "", "RNS-AIS-112", "NB26-AIS2-0012", 1, tashkentDay(-2) + "T10:15:00+05:00", tashkentDay(-7) + "T15:00:00+05:00"],
    ["r-13", "e5", "ST-2026-002", "Sardorbek Xolmatov", "ST-2026-002", "DI-22", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-CHS-201", "NB26-CHS1-0201", 0, null, tashkentDay(-4) + "T10:00:00+05:00"],
    ["r-14", "e5", "ST-2026-003", "Nilufar Saidova", "ST-2026-003", "MK-23", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-CHS-202", "NB26-CHS2-0202", 0, null, tashkentDay(-4) + "T10:10:00+05:00"],
    ["r-15", "e5", "ST-2026-004", "Bekzod Yo‘ldoshev", "ST-2026-004", "AT-201", UNIVERSITIES[1], "Talaba", 0, "", "", "RNS-CHS-203", "NB26-CHS3-0203", 0, null, tashkentDay(-4) + "T10:20:00+05:00"],
    ["r-16", "e5", "ST-2026-005", "Sevinch Abdullayeva", "ST-2026-005", "PM-19", UNIVERSITIES[2], "Talaba", 0, "", "", "RNS-CHS-204", "NB26-CHS4-0204", 0, null, tashkentDay(-4) + "T10:30:00+05:00"],
    ["r-17", "e5", "ST-2026-006", "Javohir Qodirov", "ST-2026-006", "IQ-24", UNIVERSITIES[3], "Talaba", 0, "", "", "RNS-CHS-205", "NB26-CHS5-0205", 0, null, tashkentDay(-4) + "T10:40:00+05:00"],
    ["r-18", "e5", "ST-2026-008", "Shohruh Mirzayev", "ST-2026-008", "DI-22", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-CHS-206", "NB26-CHS6-0206", 0, null, tashkentDay(-4) + "T10:50:00+05:00"],
    ["r-19", "e4", "ST-2026-003", "Nilufar Saidova", "ST-2026-003", "MK-23", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-VOL-301", "NB26-VOL1-0301", 0, null, tashkentDay(-2) + "T09:00:00+05:00"],
    ["r-20", "e4", "ST-2026-007", "Malika Tursunova", "ST-2026-007", "KI-21", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-VOL-302", "NB26-VOL2-0302", 0, null, tashkentDay(-2) + "T09:30:00+05:00"],
    ["r-21", "e6", "ST-2026-002", "Sardorbek Xolmatov", "ST-2026-002", "DI-22", UNIVERSITIES[0], "Talaba", 0, "", "", "RNS-MUS-401", "NB26-MUS1-0401", 0, null, tashkentDay(-1) + "T14:00:00+05:00"],
    ["r-22", "e7", "ST-2026-006", "Javohir Qodirov", "ST-2026-006", "IQ-24", UNIVERSITIES[3], "Talaba", 1, "", "", "RNS-KAR-501", "NB26-KAR1-0501", 0, null, tashkentDay(-1) + "T15:00:00+05:00"]
  ];
  const rSql = "INSERT OR IGNORE INTO registrations (id, event_id, user_id, name, student_id, group_name, university, participant_type, needs_document, team_name, team_members, code, verify_code, attended, checked_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
  for (const r of regs) stmts.push(db.prepare(rSql).bind(...r));

  stmts.push(db.prepare("INSERT OR IGNORE INTO orders (event_id, number, date, file_path, file_name, uploaded_by, uploaded_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind("e2", "142-T", tashkentDay(-5), "", "Renesans-buyruq-142-T.pdf", "Dilnoza Alimova", tashkentDay(-5) + "T16:30:00+05:00"));
  stmts.push(db.prepare("INSERT OR IGNORE INTO saved_events (user_id, event_id, created_at) VALUES (?, ?, ?)").bind("ST-2026-001", "e4", now));
  stmts.push(db.prepare("INSERT OR IGNORE INTO saved_events (user_id, event_id, created_at) VALUES (?, ?, ?)").bind("ST-2026-001", "e6", now));
  stmts.push(db.prepare("INSERT OR IGNORE INTO comments (id, event_id, user_id, user_name, user_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind("c-1", "e1", "ST-2026-004", "Bekzod Yo‘ldoshev", "student", "Salom! Jamoa 3 kishidan iborat bo‘lsa ham qatnashsa bo‘ladimi?", tashkentDay(-2) + "T12:15:00+05:00"));
  stmts.push(db.prepare("INSERT OR IGNORE INTO comments (id, event_id, user_id, user_name, user_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind("c-2", "e1", "ORG-2026-01", "Madina Rustamova", "organizer", "Albatta! 2 dan 4 nafargacha bo‘lgan jamoalar bemalol ro‘yxatdan o‘tishi mumkin.", tashkentDay(-2) + "T12:40:00+05:00"));
  stmts.push(db.prepare("INSERT OR IGNORE INTO reviews (id, event_id, user_id, user_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind("rev-1", "e2", "ST-2026-002", "Sardorbek Xolmatov", 5, "Savollar juda mantiqiy va qiziqarli tuzilgan, tashkilotchilarga rahmat!", tashkentDay(-3) + "T18:00:00+05:00"));
  stmts.push(db.prepare("INSERT OR IGNORE INTO reviews (id, event_id, user_id, user_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind("rev-2", "e2", "ST-2026-003", "Nilufar Saidova", 5, "Ajoyib muhit bo‘ldi, keyingi turini kutamiz.", tashkentDay(-3) + "T19:20:00+05:00"));
  stmts.push(db.prepare("INSERT OR IGNORE INTO reviews (id, event_id, user_id, user_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind("rev-3", "e3", "ST-2026-004", "Bekzod Yo‘ldoshev", 4, "Amaliy AI misollari juda foydali bo‘ldi.", tashkentDay(-1) + "T14:00:00+05:00"));
  stmts.push(db.prepare("INSERT OR IGNORE INTO announcements (id, event_id, author_id, author_name, title, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind("ann-1", "e1", "ORG-2026-01", "Madina Rustamova", "Ro‘yxatdan o‘tish va AI Fotogalereya eslatmasi", "Tadbirda suratga tushing! Rasmlaringizni umumiy galereyaga yuklasangiz, AI boshqa do‘stlaringizni ham avtomatik topib portfeliga qo‘shadi.", tashkentDay(-1) + "T17:00:00+05:00"));
  stmts.push(db.prepare("INSERT OR IGNORE INTO notifications (id, user_id, kind, title, body, link, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)")
    .bind("n-1", "ST-2026-001", "success", "Shaxsiy NB PDF tayyor!", "“Zakovat: bilimlar maydoni” uchun № 142-T buyruq biriktirildi.", "#documents", tashkentDay(-3) + "T16:40:00+05:00"));
  stmts.push(db.prepare("INSERT OR IGNORE INTO notifications (id, user_id, kind, title, body, link, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)")
    .bind("n-2", "ST-2026-001", "info", "Siz tushgan rasmlarni topishni yoqing!", "“Rasmlar” bo‘limida o‘z suratingizni qo‘shing!", "#gallery", tashkentDay(-1) + "T17:01:00+05:00"));
  stmts.push(db.prepare("INSERT OR IGNORE INTO notifications (id, user_id, kind, title, body, link, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)")
    .bind("n-3", "ADM-2026-01", "warning", "2 ta yangi tadbir arizasi kutmoqda", "Tyutor va tashkilotchi yuborgan 2 ta ariza ko‘rib chiqish navbatida.", "#review", tashkentDay(-1) + "T16:20:00+05:00"));

  await db.batch(stmts);
  seededChecked = true;
}

/* ---------------- SESSION, MEDIA, NOTIFY ---------------- */
async function getSession(request, db) {
  let token = "";
  const auth = request.headers.get("Authorization") || "";
  if (auth.startsWith("Bearer ")) token = auth.slice(7).trim();
  if (!token) {
    const cookie = request.headers.get("Cookie") || "";
    const m = /(?:^|;\s*)renesans_sid=([^;]+)/.exec(cookie);
    if (m) token = decodeURIComponent(m[1]);
  }
  if (!token) return null;
  const row = await db.prepare(`
    SELECT s.token, s.csrf, s.expires_at, u.*
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).bind(token).first();
  if (!row || Number(row.expires_at) < Date.now()) return null;
  return row;
}

async function createSession(db, userId) {
  const token = randHex(24);
  const csrf = randHex(16);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  await db.prepare("INSERT INTO sessions (token, user_id, csrf, expires_at) VALUES (?, ?, ?, ?)").bind(token, userId, csrf, expiresAt).run();
  return { token, csrf };
}

async function notify(db, userId, kind, title, body, link = "#events") {
  await db.prepare("INSERT INTO notifications (id, user_id, kind, title, body, link, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)")
    .bind(uid("n"), userId, kind, title, body, link, new Date().toISOString()).run();
}

async function parseBody(request) {
  const ct = (request.headers.get("Content-Type") || "").toLowerCase();
  const fields = {};
  const files = {};
  if (ct.includes("multipart/form-data")) {
    const fd = await request.formData();
    for (const [k, v] of fd.entries()) {
      if (v instanceof File) files[k] = v;
      else fields[k] = String(v);
    }
  } else if (ct.includes("application/json")) {
    try { Object.assign(fields, await request.json()); } catch {}
  }
  return { fields, files };
}

async function saveMedia(db, file, allowedMimes, maxBytes) {
  if (!file || !(file instanceof Blob) || file.size === 0) throw Object.assign(new Error("Fayl tanlanmagan."), { status: 400 });
  if (file.size > maxBytes) throw Object.assign(new Error(`Fayl hajmi ${Math.round(maxBytes / 1024 / 1024)} MB dan oshmasligi kerak.`), { status: 400 });
  const mime = file.type || (file.name?.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg");
  if (!allowedMimes.includes(mime)) throw Object.assign(new Error("Fayl formati qo‘llab-quvvatlanmaydi."), { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const id = uid("m");
  await db.prepare("INSERT INTO media_files (id, mime_type, data_base64, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, mime, bytesToBase64(bytes), new Date().toISOString()).run();
  return { id, mime, originalName: file.name || id };
}

function mediaUrl(origin, ref) {
  if (!ref) return "";
  if (ref.startsWith("http://") || ref.startsWith("https://") || ref.startsWith("assets/")) return ref;
  if (ref.startsWith("media:")) return `${origin}/media/${ref.slice(6)}`;
  return ref;
}

/* ---------------- LEADERBOARD, ANALYTICS, STATE ---------------- */
async function computeLeaderboard(db) {
  const { results } = await db.prepare(`
    SELECT u.id, u.name, u.group_name, u.university, u.role,
      (SELECT COUNT(*) FROM registrations r WHERE r.user_id = u.id AND r.attended = 1) as attended_count,
      (SELECT COUNT(*) FROM evidence ev WHERE ev.user_id = u.id) as evidence_count,
      (SELECT COUNT(*) FROM evidence ev WHERE ev.user_id = u.id AND ev.ai_verified = 1) as ai_evidence_count,
      (SELECT COUNT(*) FROM events e WHERE e.owner_id = u.id AND e.status = 'approved') as organized_count,
      (SELECT COUNT(*) FROM reviews rv WHERE rv.user_id = u.id) as review_count
    FROM users u WHERE u.role IN ('student','organizer','tutor')
  `).all();
  return (results || []).map(r => {
    const points = r.attended_count * 20 + r.evidence_count * 15 + r.ai_evidence_count * 5 + r.organized_count * 30 + r.review_count * 5;
    let level = "Boshlovchi";
    if (points >= 120) level = "Kampus Yulduzi";
    else if (points >= 70) level = "Faol Lider";
    else if (points >= 35) level = "Faol Ishtirokchi";
    else if (points >= 15) level = "Ilk Qadam";
    return {
      id: r.id, name: r.name, group: r.group_name, university: r.university, role: r.role,
      attendedCount: r.attended_count, evidenceCount: r.evidence_count, aiEvidenceCount: r.ai_evidence_count,
      organizedCount: r.organized_count, reviewCount: r.review_count, points, level
    };
  }).sort((a, b) => b.points - a.points || b.attendedCount - a.attendedCount).slice(0, 20);
}

async function buildStatePayload(db, session, origin, aiConfigured) {
  const user = session ? {
    id: session.id, login: session.login, name: session.name, role: session.role, kind: session.kind,
    group: session.group_name, university: session.university, telegram: session.telegram, bio: session.bio,
    faceEnrolled: Boolean(session.face_descriptor_json),
    facePhotoUrl: mediaUrl(origin, session.face_photo_url),
    faceEnrolledAt: session.face_enrolled_at || "",
    requestedRole: session.requested_role || ""
  } : null;

  const [evRes, regAllRes, wlAllRes, ordRes, revRes, comRes, annRes, galRes, pfRes, leaderboard] = await Promise.all([
    user && user.role === "admin"
      ? db.prepare("SELECT * FROM events ORDER BY date ASC, time ASC").all()
      : user
        ? db.prepare("SELECT * FROM events WHERE status = 'approved' OR owner_id = ? ORDER BY date ASC, time ASC").bind(user.id).all()
        : db.prepare("SELECT * FROM events WHERE status = 'approved' ORDER BY date ASC, time ASC").all(),
    db.prepare("SELECT * FROM registrations").all(),
    db.prepare("SELECT * FROM waitlist ORDER BY created_at ASC").all(),
    db.prepare("SELECT event_id, number, date, file_name, uploaded_by, uploaded_at FROM orders").all(),
    db.prepare("SELECT * FROM reviews ORDER BY created_at DESC").all(),
    db.prepare("SELECT * FROM comments ORDER BY created_at ASC").all(),
    db.prepare("SELECT * FROM announcements ORDER BY created_at DESC").all(),
    db.prepare("SELECT ep.*, e.title as event_title, e.date as event_date FROM event_photos ep JOIN events e ON e.id = ep.event_id WHERE e.status = 'approved' ORDER BY ep.created_at DESC LIMIT 60").all(),
    db.prepare("SELECT pf.id, pf.photo_id, pf.box_json, pf.matched_user_id, pf.confidence, pf.status, u.name as matched_name FROM photo_faces pf LEFT JOIN users u ON u.id = pf.matched_user_id").all(),
    computeLeaderboard(db)
  ]);

  const allRegs = regAllRes.results || [];
  const allWl = wlAllRes.results || [];
  const visibleEvents = evRes.results || [];
  const galleryRows = galRes.results || [];
  const allFaces = pfRes.results || [];

  const statsMap = new Map();
  for (const r of allRegs) statsMap.set(r.event_id, (statsMap.get(r.event_id) || 0) + 1);
  const wlMap = new Map();
  for (const w of allWl) wlMap.set(w.event_id, (wlMap.get(w.event_id) || 0) + 1);
  const photosCountMap = new Map();
  for (const p of galleryRows) photosCountMap.set(p.event_id, (photosCountMap.get(p.event_id) || 0) + 1);

  const reviewsMap = new Map();
  for (const r of (revRes.results || [])) {
    if (!reviewsMap.has(r.event_id)) reviewsMap.set(r.event_id, { sum: 0, count: 0, avg: 0, items: [] });
    const entry = reviewsMap.get(r.event_id);
    entry.sum += r.rating; entry.count++; entry.avg = Number((entry.sum / entry.count).toFixed(1));
    entry.items.push({ id: r.id, userId: r.user_id, userName: r.user_name, rating: r.rating, comment: r.comment, createdAt: r.created_at });
  }
  const commentsMap = new Map();
  for (const c of (comRes.results || [])) {
    if (!commentsMap.has(c.event_id)) commentsMap.set(c.event_id, []);
    commentsMap.get(c.event_id).push({ id: c.id, userId: c.user_id, userName: c.user_name, userRole: c.user_role, body: c.body, createdAt: c.created_at });
  }
  const announcementsMap = new Map();
  for (const a of (annRes.results || [])) {
    if (!announcementsMap.has(a.event_id)) announcementsMap.set(a.event_id, []);
    announcementsMap.get(a.event_id).push({ id: a.id, authorName: a.author_name, title: a.title, body: a.body, createdAt: a.created_at });
  }

  const events = visibleEvents.map(row => {
    const rev = reviewsMap.get(row.id) || { avg: 0, count: 0, items: [] };
    return {
      id: row.id, title: row.title, category: row.category, date: row.date, time: row.time, endTime: row.end_time,
      location: row.location, university: row.university, scope: row.scope, capacity: row.capacity,
      participants: statsMap.get(row.id) || 0, waitlistCount: wlMap.get(row.id) || 0, photosCount: photosCountMap.get(row.id) || 0,
      orderNeeded: Boolean(row.order_needed), teamEnabled: Boolean(row.team_enabled), teamMaxSize: row.team_max_size,
      targetGroups: row.target_groups || "", description: row.description, organizer: row.organizer,
      organizerType: row.organizer_type, ownerId: row.owner_id, status: row.status, reviewNote: row.review_note,
      reviewedBy: row.reviewed_by, reviewedAt: row.reviewed_at, coverUrl: mediaUrl(origin, row.cover_url),
      submittedAt: row.submitted_at, ratingAvg: rev.avg, ratingCount: rev.count, reviews: rev.items,
      comments: commentsMap.get(row.id) || [], announcements: announcementsMap.get(row.id) || []
    };
  });

  const orders = {};
  for (const o of (ordRes.results || [])) {
    orders[o.event_id] = { number: o.number, date: o.date, fileName: o.file_name, uploadedBy: o.uploaded_by, uploadedAt: o.uploaded_at };
  }

  const facesByPhoto = new Map();
  for (const pf of allFaces) {
    if (!facesByPhoto.has(pf.photo_id)) facesByPhoto.set(pf.photo_id, []);
    let box = { x: 0, y: 0, w: 0.2, h: 0.2 };
    try { box = JSON.parse(pf.box_json); } catch {}
    facesByPhoto.get(pf.photo_id).push({
      id: pf.id, box, matchedUserId: pf.matched_user_id,
      matchedName: pf.status === "confirmed" || pf.matched_user_id === user?.id ? pf.matched_name : null,
      confidence: pf.confidence, status: pf.status
    });
  }

  const gallery = galleryRows.map(p => ({
    id: p.id, eventId: p.event_id, eventTitle: p.event_title, eventDate: p.event_date,
    uploaderId: p.uploader_id, uploaderName: p.uploader_name, url: mediaUrl(origin, p.file_path),
    caption: p.caption, facesCount: p.faces_count, faces: facesByPhoto.get(p.id) || [], createdAt: p.created_at
  }));

  // Analytics
  const approved = visibleEvents.filter(e => e.status === "approved");
  const totalRegs = allRegs.length;
  const totalAttended = allRegs.filter(r => r.attended).length;
  const byCategory = {};
  for (const c of ["tech", "science", "culture", "sport", "volunteer"]) byCategory[c] = { events: 0, registrations: 0 };
  const evCat = new Map();
  for (const e of approved) { evCat.set(e.id, e.category); if (byCategory[e.category]) byCategory[e.category].events++; }
  for (const r of allRegs) { const c = evCat.get(r.event_id); if (c && byCategory[c]) byCategory[c].registrations++; }
  const byUniversity = {};
  for (const u of UNIVERSITIES) byUniversity[u] = { events: 0, participants: 0 };
  for (const e of approved) { if (!byUniversity[e.university]) byUniversity[e.university] = { events: 0, participants: 0 }; byUniversity[e.university].events++; }
  for (const r of allRegs) { if (!byUniversity[r.university]) byUniversity[r.university] = { events: 0, participants: 0 }; byUniversity[r.university].participants++; }
  const topEvents = approved.map(e => {
    const er = allRegs.filter(r => r.event_id === e.id);
    return {
      id: e.id, title: e.title, category: e.category, date: e.date, capacity: e.capacity,
      registered: er.length, attended: er.filter(r => r.attended).length, waitlist: wlMap.get(e.id) || 0,
      fillRate: Math.min(100, Math.round((er.length / Math.max(1, e.capacity)) * 100))
    };
  }).sort((a, b) => b.registered - a.registered).slice(0, 6);

  const analytics = {
    summary: {
      totalEvents: approved.length,
      pendingProposals: visibleEvents.filter(e => e.status === "pending").length,
      totalRegistrations: totalRegs, totalAttended,
      attendanceRate: totalRegs ? Math.round((totalAttended / totalRegs) * 100) : 0,
      waitlistTotal: allWl.length, docRequests: allRegs.filter(r => r.needs_document).length,
      ordersAttached: Object.keys(orders).length, galleryPhotos: galleryRows.length,
      aiFacesMatched: allFaces.filter(f => f.status === "ai_matched" || f.status === "confirmed").length
    },
    byCategory, byUniversity, topEvents, scope: user?.role === "admin" ? "all" : "public"
  };

  let registrations = [], myWaitlist = [], evidence = [], savedEventIds = [], notifications = [], aiMatches = [];
  let settings = { ...DEFAULT_SETTINGS };

  if (user) {
    settings = normalizeSettings(session.settings_json);
    const [eviRes, matchRes, savedRes, notifRes] = await Promise.all([
      db.prepare("SELECT * FROM evidence WHERE user_id = ? ORDER BY created_at DESC").bind(user.id).all(),
      db.prepare(`
        SELECT pf.id as face_id, pf.photo_id, pf.event_id, pf.box_json, pf.confidence, pf.status, pf.created_at,
               ep.file_path, ep.uploader_name, ep.caption, e.title as event_title, e.date as event_date
        FROM photo_faces pf JOIN event_photos ep ON ep.id = pf.photo_id JOIN events e ON e.id = pf.event_id
        WHERE pf.matched_user_id = ? AND pf.status IN ('ai_matched', 'confirmed')
        ORDER BY CASE pf.status WHEN 'ai_matched' THEN 0 ELSE 1 END, pf.created_at DESC
      `).bind(user.id).all(),
      db.prepare("SELECT event_id FROM saved_events WHERE user_id = ?").bind(user.id).all(),
      db.prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30").bind(user.id).all()
    ]);

    registrations = allRegs.filter(r => r.user_id === user.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(r => ({
        id: r.id, eventId: r.event_id, name: r.name, studentId: r.student_id, group: r.group_name,
        university: r.university, participantType: r.participant_type, needsDocument: Boolean(r.needs_document),
        teamName: r.team_name, teamMembers: r.team_members, code: r.code, verifyCode: r.verify_code,
        attended: Boolean(r.attended), checkedAt: r.checked_at, aiVerified: Boolean(r.ai_verified),
        aiConfidence: r.ai_confidence, aiPhotoUrl: mediaUrl(origin, r.ai_photo_url), usedAt: r.used_at, createdAt: r.created_at
      }));

    myWaitlist = allWl.filter(w => w.user_id === user.id).map(w => ({
      id: w.id, eventId: w.event_id,
      position: allWl.filter(x => x.event_id === w.event_id && x.created_at <= w.created_at).length,
      needsDocument: Boolean(w.needs_document), teamName: w.team_name, createdAt: w.created_at
    }));

    evidence = (eviRes.results || []).map(ev => ({
      id: ev.id, registrationId: ev.registration_id, eventId: ev.event_id, type: ev.mime_type,
      url: mediaUrl(origin, ev.file_path), note: ev.note, aiVerified: Boolean(ev.ai_verified),
      aiConfidence: ev.ai_confidence, sourcePhotoId: ev.source_photo_id, createdAt: ev.created_at
    }));

    aiMatches = (matchRes.results || []).map(m => {
      let box = { x: 0, y: 0, w: 0.2, h: 0.2 };
      try { box = JSON.parse(m.box_json); } catch {}
      return {
        faceId: m.face_id, photoId: m.photo_id, eventId: m.event_id, eventTitle: m.event_title,
        eventDate: m.event_date, uploaderName: m.uploader_name, caption: m.caption,
        url: mediaUrl(origin, m.file_path), box, confidence: m.confidence, status: m.status, createdAt: m.created_at
      };
    });

    savedEventIds = (savedRes.results || []).map(s => s.event_id);
    notifications = (notifRes.results || []).map(n => ({
      id: n.id, kind: n.kind, title: n.title, body: n.body, link: n.link, isRead: Boolean(n.is_read), createdAt: n.created_at
    }));
  }

  return {
    authenticated: Boolean(user),
    aiConfigured,
    csrf: session?.csrf || "",
    profile: user,
    role: user?.role || "guest",
    settings,
    universities: UNIVERSITIES,
    events, registrations, waitlist: myWaitlist, orders, evidence, gallery, aiMatches,
    savedEventIds, notifications, leaderboard, analytics
  };
}

function validateEventPayload(fields, isEdit = false) {
  const title = String(fields.title || "").trim();
  const category = String(fields.category || "").trim();
  const scope = fields.scope === "inter" ? "inter" : "internal";
  const description = String(fields.description || "").trim();
  const date = String(fields.date || "").trim();
  const time = String(fields.time || "").trim();
  const endTime = String(fields.endTime || fields.end_time || "").trim();
  const university = String(fields.university || "").trim();
  const location = String(fields.location || "").trim();
  const organizer = String(fields.organizer || "").trim();
  const organizerType = String(fields.organizerType || fields.organizer_type || "Tashkilotchi").trim();
  const targetGroups = String(fields.targetGroups || fields.target_groups || "").trim().slice(0, 120);
  const capacity = Number(fields.capacity);
  const orderNeeded = fields.orderNeeded === true || fields.orderNeeded === "true" || fields.orderNeeded === "on" || fields.orderNeeded === "1";
  const teamEnabled = fields.teamEnabled === true || fields.teamEnabled === "true" || fields.teamEnabled === "on" || fields.teamEnabled === "1";
  const teamMaxSize = Math.min(10, Math.max(2, Number(fields.teamMaxSize || 4) || 4));

  if (title.length < 5 || title.length > 120) throw Object.assign(new Error("Tadbir nomi 5 dan 120 belgigacha bo‘lishi kerak."), { status: 400 });
  if (!VALID_CATEGORIES.has(category)) throw Object.assign(new Error("Noto‘g‘ri tadbir yo‘nalishi."), { status: 400 });
  if (description.length < 20 || description.length > 4000) throw Object.assign(new Error("Tavsif kamida 20 belgidan iborat bo‘lsin."), { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Object.assign(new Error("Sana formati noto‘g‘ri."), { status: 400 });
  if (!/^\d{2}:\d{2}$/.test(time) || !/^\d{2}:\d{2}$/.test(endTime)) throw Object.assign(new Error("Vaqt formati noto‘g‘ri."), { status: 400 });
  if (endTime <= time) throw Object.assign(new Error("Tugash vaqti boshlanish vaqtidan keyin bo‘lishi kerak."), { status: 400 });
  if (!isEdit) {
    const startMs = new Date(`${date}T${time}:00+05:00`).getTime();
    if (!Number.isFinite(startMs) || startMs <= Date.now() - 60000) throw Object.assign(new Error("Tadbir uchun kelajakdagi sana va vaqtni tanlang."), { status: 400 });
  }
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000) throw Object.assign(new Error("Ishtirokchilar soni 1 dan 10000 gacha bo‘lishi kerak."), { status: 400 });
  if (location.length < 3 || location.length > 150) throw Object.assign(new Error("Manzilni to‘liq kiriting."), { status: 400 });
  if (organizer.length < 3 || organizer.length > 100) throw Object.assign(new Error("Tashkilotchi nomini kiriting."), { status: 400 });
  if (!UNIVERSITIES.includes(university)) throw Object.assign(new Error("Universitet ro‘yxatdan tanlanishi kerak."), { status: 400 });
  return { title, category, scope, description, date, time, endTime, university, location, organizer, organizerType, targetGroups, capacity, orderNeeded, teamEnabled, teamMaxSize };
}

async function rescanPhotosForUser(db, userId, userDescriptor) {
  const { results } = await db.prepare("SELECT id, descriptor_json, matched_user_id, status, confidence FROM photo_faces WHERE status IN ('unmatched', 'ai_matched')").all();
  let matchedCount = 0;
  for (const f of (results || [])) {
    if (f.matched_user_id === userId) continue;
    const desc = parseDescriptor(f.descriptor_json);
    if (!desc) continue;
    const dist = euclideanDistance(userDescriptor, desc);
    if (dist <= MATCH_THRESHOLD) {
      const conf = distanceToConfidence(dist);
      if (f.status === "unmatched" || conf > f.confidence) {
        await db.prepare("UPDATE photo_faces SET matched_user_id = ?, confidence = ?, status = 'ai_matched' WHERE id = ?").bind(userId, conf, f.id).run();
        matchedCount++;
      }
    }
  }
  if (matchedCount > 0) {
    await notify(db, userId, "success", `Siz tushgan ${matchedCount} ta rasm topildi!`,
      "Boshqalar yuklagan tadbir rasmlari ichidan siz tushgan rasmlar aniqlandi.", "#gallery");
  }
  return matchedCount;
}

async function indexPhotoFaces(db, photoId, ev, rawFaces, uploaderId) {
  let facesArr = [];
  if (typeof rawFaces === "string" && rawFaces.trim()) { try { facesArr = JSON.parse(rawFaces); } catch {} }
  else if (Array.isArray(rawFaces)) facesArr = rawFaces;
  if (!Array.isArray(facesArr)) facesArr = [];

  const { results } = await db.prepare("SELECT id, name, face_descriptor_json FROM users WHERE face_descriptor_json != ''").all();
  const enrolled = (results || []).map(u => ({ id: u.id, name: u.name, descriptor: parseDescriptor(u.face_descriptor_json) })).filter(u => u.descriptor);
  const now = new Date().toISOString();
  const matchedUsers = [];
  const seen = new Set();
  let validFaces = 0;

  for (const item of facesArr.slice(0, 30)) {
    const desc = parseDescriptor(item?.descriptor);
    if (!desc) continue;
    validFaces++;
    const box = sanitizeBox(item.box);
    const best = findBestUserMatch(desc, enrolled);
    let matchedUserId = null, confidence = 0, status = "unmatched";
    if (best && !seen.has(best.userId)) {
      seen.add(best.userId);
      matchedUserId = best.userId; confidence = best.confidence; status = "ai_matched";
      matchedUsers.push({ userId: best.userId, userName: best.userName, confidence });
      if (best.userId !== uploaderId) {
        await notify(db, best.userId, "success", `«${ev.title}» tadbirida siz tushgan rasm topildi!`,
          `Guruh rasmida siz aniqlandingiz (${confidence}% moslik).`, "#gallery");
      }
    }
    await db.prepare("INSERT INTO photo_faces (id, photo_id, event_id, box_json, descriptor_json, matched_user_id, confidence, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(uid("face"), photoId, ev.id, JSON.stringify(box), JSON.stringify(Array.from(desc)), matchedUserId, confidence, status, now).run();
  }
  await db.prepare("UPDATE event_photos SET faces_count = ? WHERE id = ?").bind(validFaces, photoId).run();
  return { validFaces, matchedUsers };
}

function canManageEvent(session, ev) {
  return Boolean(session && ev && (session.role === "admin" || ev.owner_id === session.id));
}

/* ---------------- WORKER ENTRYPOINT ---------------- */
export default {
  async fetch(request, env) {
    const cors = buildCors(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method;
    const aiKey = (env.GEMINI_API_KEY || "").trim();

    try {
      if (method === "GET" && (pathname === "/" || pathname === "/health" || pathname === "/api/health")) {
        return sendJson({ status: "ok", service: "renesans-tadbirlar-api", aiConfigured: Boolean(aiKey), dbBound: Boolean(env.DB) }, 200, cors);
      }

      if (!env.DB) return sendError(503, "D1 ma’lumotlar bazasi ulanmagan.", cors);
      await ensureSeeded(env.DB);

      // Media serving
      const mediaMatch = /^\/media\/([^/]+)$/.exec(pathname);
      if (method === "GET" && mediaMatch) {
        const row = await env.DB.prepare("SELECT mime_type, data_base64 FROM media_files WHERE id = ?").bind(mediaMatch[1]).first();
        if (!row) return sendError(404, "Fayl topilmadi.", cors);
        return new Response(base64ToBytes(row.data_base64), {
          status: 200,
          headers: { ...cors, "Content-Type": row.mime_type, "Cache-Control": "public, max-age=604800" }
        });
      }

      const session = await getSession(request, env.DB);

      if (method === "GET" && (pathname === "/api/state" || pathname === "/api/bootstrap")) {
        return sendJson(await buildStatePayload(env.DB, session, url.origin, Boolean(aiKey)), 200, cors);
      }

      if (method === "POST" && pathname === "/api/auth/login") {
        const { fields } = await parseBody(request);
        const login = String(fields.login || "").trim().toLowerCase();
        const password = String(fields.password || "");
        if (!login || !password) return sendError(400, "ID/login va parolni kiriting.", cors);
        const user = await env.DB.prepare("SELECT * FROM users WHERE lower(login) = ? OR lower(id) = ?").bind(login, login).first();
        if (!user || !(await verifyPassword(password, user.password_hash))) return sendError(401, "Login/ID yoki parol noto‘g‘ri.", cors);
        const sess = await createSession(env.DB, user.id);
        return sendJson({ ok: true, userId: user.id, token: sess.token, csrf: sess.csrf }, 200, cors);
      }

      if (method === "POST" && pathname === "/api/auth/register") {
        const { fields } = await parseBody(request);
        const name = String(fields.name || "").trim();
        const login = String(fields.login || "").trim().toLowerCase();
        const password = String(fields.password || "");
        const group = String(fields.group || "").trim();
        const university = String(fields.university || UNIVERSITIES[0]).trim();
        const requestedRole = ["tutor", "organizer"].includes(fields.requestedRole) ? fields.requestedRole : "";
        if (name.length < 3 || name.length > 80) return sendError(400, "Ism va familiyangizni to‘liq kiriting.", cors);
        if (!/^[a-z0-9._-]{3,32}$/.test(login)) return sendError(400, "Login 3–32 ta lotin harfi, raqam yoki . _ - dan iborat bo‘lsin.", cors);
        if (password.length < 6) return sendError(400, "Parol kamida 6 belgidan iborat bo‘lsin.", cors);
        if (!UNIVERSITIES.includes(university)) return sendError(400, "Universitetni tanlang.", cors);
        if (!group) return sendError(400, "Guruh yoki kafedra nomini kiriting.", cors);
        if (await env.DB.prepare("SELECT id FROM users WHERE lower(login) = ?").bind(login).first()) return sendError(409, "Bu login allaqachon band.", cors);

        const userId = `ST-2026-${String(Math.floor(100 + Math.random() * 899))}`;
        await env.DB.prepare("INSERT INTO users (id, login, password_hash, name, role, kind, group_name, university, telegram, bio, settings_json, requested_role, created_at) VALUES (?, ?, ?, ?, 'student', 'student', ?, ?, ?, '', ?, ?, ?)")
          .bind(userId, login, await hashPassword(password), name, group, university, String(fields.telegram || "").trim(), JSON.stringify(DEFAULT_SETTINGS), requestedRole, new Date().toISOString()).run();
        await notify(env.DB, userId, "success", "Renesans platformasiga xush kelibsiz!", `Hisobingiz yaratildi (ID: ${userId}).`, "#gallery");
        const sess = await createSession(env.DB, userId);
        return sendJson({ ok: true, userId, token: sess.token, csrf: sess.csrf }, 201, cors);
      }

      if (method === "POST" && pathname === "/api/auth/logout") {
        if (session) await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(session.token).run();
        return sendJson({ ok: true }, 200, cors);
      }

      const icsMatch = /^\/api\/events\/([^/]+)\/ics$/.exec(pathname);
      if (method === "GET" && icsMatch) {
        const ev = await env.DB.prepare("SELECT * FROM events WHERE id = ? AND status = 'approved'").bind(decodeURIComponent(icsMatch[1])).first();
        if (!ev) return sendError(404, "Tadbir topilmadi.", cors);
        const dtStart = `${ev.date.replace(/-/g, "")}T${ev.time.replace(":", "")}00`;
        const dtEnd = `${ev.date.replace(/-/g, "")}T${ev.end_time.replace(":", "")}00`;
        const esc = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
        const ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Renesans Tadbirlar//UZ","CALSCALE:GREGORIAN","BEGIN:VEVENT",`UID:${ev.id}@renesans-tadbir.uz`,`DTSTART;TZID=Asia/Tashkent:${dtStart}`,`DTEND;TZID=Asia/Tashkent:${dtEnd}`,`SUMMARY:${esc(ev.title)}`,`DESCRIPTION:${esc(ev.description)}`,`LOCATION:${esc(ev.location + ", " + ev.university)}`,"END:VEVENT","END:VCALENDAR"].join("\r\n");
        return new Response(ics, { status: 200, headers: { ...cors, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="renesans-${ev.id}.ics"` } });
      }

      /* ---------------- LIVE GEMINI AI ENDPOINTS (Public Chat + Authenticated Tools) ---------------- */
      if (method === "POST" && pathname === "/api/ai/chat") {
        if (!aiKey) return sendError(503, "Gemini API kaliti serverda sozlanmagan.", cors);
        const { fields } = await parseBody(request);
        const message = String(fields.message || "").trim().slice(0, 1500);
        const history = Array.isArray(fields.history) ? fields.history.slice(-8) : [];
        if (!message) return sendError(400, "Savol matnini kiriting.", cors);

        const { results: evList } = await env.DB.prepare("SELECT id, title, category, date, time, location, university, scope, capacity, order_needed FROM events WHERE status = 'approved' ORDER BY date ASC LIMIT 12").all();
        const eventsBrief = (evList || []).map(e => `- ${e.title} (${e.date} ${e.time}, ${e.location}, ${e.university}, ${e.scope === "inter" ? "universitetlararo" : "ichki"}${e.order_needed ? ", NB buyrug'i bor" : ""})`).join("\n");
        const userCtx = session ? `Foydalanuvchi: ${session.name}, roli: ${session.role}, guruh: ${session.group_name}, universitet: ${session.university}.` : "Foydalanuvchi: mehmon (hali kirmagan).";
        const systemPrompt = `Sen Renesans Tadbirlar 2.0 universitet platformasining aqlli AI Yordamchisisan. O'zbek (lotin) tilida aniq, samimiy, qisqa va foydali javob ber.\n${userCtx}\nHozirgi tasdiqlangan tadbirlar:\n${eventsBrief}\n\nPlatforma qoidalari: tadbirga ro'yxatdan o'tganda QR chipta beriladi; qatnashuv QR/AI orqali tasdiqlangach +20 ball va foto isbotga +15 ball (+5 AI yuz tasdig'i); NB hujjati faqat qatnashuvi tasdiqlangan va universitet buyrug'i yuklangan tadbirlar uchun shaxsiy bir martalik Code-128 shtrix-kodli PDF shaklida beriladi.`;

        const contents = [];
        for (const turn of history) {
          const role = turn.role === "model" ? "model" : "user";
          const txt = String(turn.text || "").trim().slice(0, 800);
          if (!txt) continue;
          if (contents.length && contents[contents.length - 1].role === role) contents[contents.length - 1].parts[0].text += "\n" + txt;
          else contents.push({ role, parts: [{ text: txt }] });
        }
        if (contents.length && contents[contents.length - 1].role === "user") contents[contents.length - 1].parts[0].text += "\n" + message;
        else contents.push({ role: "user", parts: [{ text: message }] });

        const res = await callGemini(aiKey, { systemPrompt, contents, maxOutputTokens: 700 });
        if (!res.ok) return sendError(res.status || 502, `Gemini AI xatosi: ${res.error}`, cors);
        return sendJson({ ok: true, reply: res.text, model: res.model }, 200, cors);
      }

      if (!session) return sendError(401, "Davom etish uchun hisobingizga kiring.", cors);

      if (method === "POST" && pathname === "/api/ai/draft-event") {
        if (!aiKey) return sendError(503, "Gemini API kaliti serverda sozlanmagan.", cors);
        const { fields } = await parseBody(request);
        const title = String(fields.title || "").trim().slice(0, 120);
        const category = String(fields.category || "tech").trim();
        const university = String(fields.university || session.university).trim();
        if (title.length < 3) return sendError(400, "Avval tadbir nomini kiriting (kamida 3 belgi).", cors);
        const prompt = `Universitet tadbiri uchun o'zbek (lotin) tilida professional, talabalarni qiziqtiradigan tavsif va maqsadli guruhlar tavsiyasini yoz. Tadbir nomi: "${title}". Yo'nalish: ${category}. Universitet: ${university}. Faqat JSON qaytar: {"description":"2-3 paragraf, 220-450 belgi","targetGroups":"masalan: KI-21, DI-22 yoki Barcha fakultetlar"}`;
        const res = await callGemini(aiKey, { contents: [{ role: "user", parts: [{ text: prompt }] }], maxOutputTokens: 500, responseMimeType: "application/json" });
        if (!res.ok) return sendError(res.status || 502, `Gemini AI xatosi: ${res.error}`, cors);
        try {
          const parsed = JSON.parse(res.text.replace(/```json|```/g, "").trim());
          return sendJson({ ok: true, description: String(parsed.description || "").trim(), targetGroups: String(parsed.targetGroups || "").trim(), model: res.model }, 200, cors);
        } catch {
          return sendJson({ ok: true, description: res.text.trim(), targetGroups: "Barcha guruhlar", model: res.model }, 200, cors);
        }
      }

      if (method === "POST" && pathname === "/api/ai/analyze-photo") {
        if (!aiKey) return sendError(503, "Gemini API kaliti serverda sozlanmagan.", cors);
        const { fields } = await parseBody(request);
        const imageBase64 = String(fields.imageBase64 || "").replace(/^data:image\/[^;]+;base64,/, "");
        const mimeType = String(fields.mimeType || "image/jpeg");
        const eventTitle = String(fields.eventTitle || "Universitet tadbiri").slice(0, 120);
        if (!imageBase64 || imageBase64.length > 3_500_000) return sendError(400, "Rasm ma’lumoti noto‘g‘ri yoki juda katta.", cors);
        const res = await callGemini(aiKey, {
          contents: [{
            role: "user",
            parts: [
              { inlineData: { mimeType, data: imageBase64 } },
              { text: `Bu rasm "${eventTitle}" universitet tadbiriga yuklanmoqda. O'zbek (lotin) tilida 1 ta chiroyli qisqa izoh (caption, 40-120 belgi) va rasmda taxminan nechta kishi borligini yoz. Faqat JSON qaytar: {"caption":"...","peopleEstimate":3}` }
            ]
          }],
          maxOutputTokens: 250,
          responseMimeType: "application/json"
        });
        if (!res.ok) return sendError(res.status || 502, `Gemini Vision xatosi: ${res.error}`, cors);
        try {
          const parsed = JSON.parse(res.text.replace(/```json|```/g, "").trim());
          return sendJson({ ok: true, caption: String(parsed.caption || "").trim(), peopleEstimate: Number(parsed.peopleEstimate || 0), model: res.model }, 200, cors);
        } catch {
          return sendJson({ ok: true, caption: res.text.trim().slice(0, 180), peopleEstimate: 0, model: res.model }, 200, cors);
        }
      }

      /* ---------------- PASSWORD & ADMIN ---------------- */
      if (method === "POST" && pathname === "/api/auth/change-password") {
        const { fields } = await parseBody(request);
        if (!(await verifyPassword(String(fields.currentPassword || ""), session.password_hash))) return sendError(400, "Joriy parol noto‘g‘ri.", cors);
        const nextPass = String(fields.newPassword || "");
        if (nextPass.length < 6) return sendError(400, "Yangi parol kamida 6 belgidan iborat bo‘lsin.", cors);
        await env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(await hashPassword(nextPass), session.id).run();
        return sendJson({ ok: true }, 200, cors);
      }

      if (method === "GET" && pathname === "/api/admin/users") {
        if (session.role !== "admin") return sendError(403, "Faqat universitet mas’uli ko‘ra oladi.", cors);
        const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
        const res = q
          ? await env.DB.prepare("SELECT id, login, name, role, group_name, university, requested_role, face_enrolled_at, created_at FROM users WHERE lower(id) LIKE ? OR lower(name) LIKE ? OR lower(login) LIKE ? OR lower(group_name) LIKE ? ORDER BY CASE WHEN requested_role != '' THEN 0 ELSE 1 END, created_at DESC LIMIT 100").bind(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`).all()
          : await env.DB.prepare("SELECT id, login, name, role, group_name, university, requested_role, face_enrolled_at, created_at FROM users ORDER BY CASE WHEN requested_role != '' THEN 0 ELSE 1 END, created_at DESC LIMIT 100").all();
        return sendJson({ users: res.results || [] }, 200, cors);
      }

      if (method === "POST" && pathname === "/api/admin/users") {
        if (session.role !== "admin") return sendError(403, "Ruxsat yo‘q.", cors);
        const { fields } = await parseBody(request);
        const name = String(fields.name || "").trim();
        const login = String(fields.login || "").trim().toLowerCase();
        const password = String(fields.password || "");
        const role = ["student", "organizer", "tutor", "admin"].includes(fields.role) ? fields.role : "student";
        const group = String(fields.group || "").trim();
        const university = String(fields.university || UNIVERSITIES[0]).trim();
        const customId = String(fields.id || "").trim().toUpperCase();
        if (name.length < 3 || !/^[a-z0-9._-]{3,32}$/.test(login) || password.length < 6) return sendError(400, "Ma’lumotlarni to‘g‘ri kiriting.", cors);
        if (await env.DB.prepare("SELECT id FROM users WHERE lower(login) = ?").bind(login).first()) return sendError(409, "Bu login allaqachon band.", cors);
        const prefix = role === "admin" ? "ADM" : role === "tutor" ? "TUT" : role === "organizer" ? "ORG" : "ST";
        const userId = customId || `${prefix}-2026-${String(Math.floor(100 + Math.random() * 899))}`;
        await env.DB.prepare("INSERT INTO users (id, login, password_hash, name, role, kind, group_name, university, telegram, bio, settings_json, requested_role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '', ?, '', ?)")
          .bind(userId, login, await hashPassword(password), name, role, role, group, university, JSON.stringify(DEFAULT_SETTINGS), new Date().toISOString()).run();
        return sendJson({ ok: true, id: userId }, 201, cors);
      }

      const adminRoleMatch = /^\/api\/admin\/users\/([^/]+)\/role$/.exec(pathname);
      if (method === "PATCH" && adminRoleMatch) {
        if (session.role !== "admin") return sendError(403, "Faqat mas’ul rol o‘zgartira oladi.", cors);
        const targetId = decodeURIComponent(adminRoleMatch[1]);
        if (targetId === session.id) return sendError(400, "O‘zingizning rolingizni o‘zgartira olmaysiz.", cors);
        const { fields } = await parseBody(request);
        const nextRole = ["student", "organizer", "tutor", "admin"].includes(fields.role) ? fields.role : "";
        if (!nextRole) return sendError(400, "Noto‘g‘ri rol.", cors);
        await env.DB.prepare("UPDATE users SET role = ?, kind = ?, requested_role = '' WHERE id = ?").bind(nextRole, nextRole, targetId).run();
        return sendJson({ ok: true }, 200, cors);
      }

      /* ---------------- AI FACE ENROLLMENT ---------------- */
      if (method === "POST" && pathname === "/api/face/enroll") {
        const { fields, files } = await parseBody(request);
        const desc = parseDescriptor(fields.descriptor);
        if (!desc) return sendError(400, "AI yuz vektori (128-D) topilmadi.", cors);
        const saved = await saveMedia(env.DB, files.photo, ["image/jpeg", "image/png", "image/webp"], 4 * 1024 * 1024);
        const ref = `media:${saved.id}`;
        await env.DB.prepare("UPDATE users SET face_photo_url = ?, face_descriptor_json = ?, face_enrolled_at = ? WHERE id = ?")
          .bind(ref, JSON.stringify(Array.from(desc)), new Date().toISOString(), session.id).run();
        const matchedCount = await rescanPhotosForUser(env.DB, session.id, desc);
        return sendJson({ ok: true, facePhotoUrl: mediaUrl(url.origin, ref), matchedCount }, 200, cors);
      }

      if (method === "POST" && pathname === "/api/face/rescan") {
        const desc = parseDescriptor(session.face_descriptor_json);
        if (!desc) return sendError(400, "Avval yuz etaloningizni ro‘yxatdan o‘tkazing.", cors);
        const matchedCount = await rescanPhotosForUser(env.DB, session.id, desc);
        return sendJson({ ok: true, matchedCount }, 200, cors);
      }

      if (method === "DELETE" && pathname === "/api/face/enroll") {
        await env.DB.prepare("UPDATE users SET face_photo_url = '', face_descriptor_json = '', face_enrolled_at = '' WHERE id = ?").bind(session.id).run();
        await env.DB.prepare("UPDATE photo_faces SET matched_user_id = NULL, confidence = 0, status = 'unmatched' WHERE matched_user_id = ? AND status = 'ai_matched'").bind(session.id).run();
        return sendJson({ ok: true }, 200, cors);
      }

      const faceActMatch = /^\/api\/face\/matches\/([^/]+)\/(confirm|reject)$/.exec(pathname);
      if (method === "POST" && faceActMatch) {
        const faceId = decodeURIComponent(faceActMatch[1]);
        const action = faceActMatch[2];
        const pf = await env.DB.prepare("SELECT pf.*, ep.file_path, ep.uploader_name, ep.caption FROM photo_faces pf JOIN event_photos ep ON ep.id = pf.photo_id WHERE pf.id = ? AND pf.matched_user_id = ?").bind(faceId, session.id).first();
        if (!pf) return sendError(404, "AI yuz mosligi topilmadi.", cors);
        if (action === "reject") {
          await env.DB.prepare("UPDATE photo_faces SET status = 'rejected', matched_user_id = NULL, confidence = 0 WHERE id = ?").bind(faceId).run();
          return sendJson({ ok: true, status: "rejected" }, 200, cors);
        }
        await env.DB.prepare("UPDATE photo_faces SET status = 'confirmed' WHERE id = ?").bind(faceId).run();
        let reg = await env.DB.prepare("SELECT * FROM registrations WHERE event_id = ? AND user_id = ?").bind(pf.event_id, session.id).first();
        const now = new Date().toISOString();
        if (!reg) {
          const regId = uid("r");
          await env.DB.prepare("INSERT INTO registrations (id, event_id, user_id, name, student_id, group_name, university, participant_type, needs_document, code, verify_code, attended, checked_at, ai_verified, ai_confidence, ai_photo_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'Talaba', 0, ?, ?, 1, ?, 1, ?, ?, ?)")
            .bind(regId, pf.event_id, session.id, session.name, session.id, session.group_name, session.university, makeTicketCode(), makeVerifyCode(), now, pf.confidence, pf.file_path, now).run();
          reg = { id: regId };
        } else {
          await env.DB.prepare("UPDATE registrations SET ai_verified = 1, ai_confidence = MAX(ai_confidence, ?), ai_photo_url = ?, attended = 1, checked_at = COALESCE(checked_at, ?) WHERE id = ?")
            .bind(pf.confidence, pf.file_path, now, reg.id).run();
        }
        if (!(await env.DB.prepare("SELECT id FROM evidence WHERE user_id = ? AND source_photo_id = ?").bind(session.id, pf.photo_id).first())) {
          await env.DB.prepare("INSERT INTO evidence (id, registration_id, event_id, user_id, mime_type, file_path, note, ai_verified, ai_confidence, source_photo_id, created_at) VALUES (?, ?, ?, ?, 'image/jpeg', ?, ?, 1, ?, ?, ?)")
            .bind(uid("media"), reg.id, pf.event_id, session.id, pf.file_path, `AI yuz tanish orqali tasdiqlangan (${pf.confidence}% moslik) — ${pf.uploader_name} yuklagan rasmdan.`, pf.confidence, pf.photo_id, now).run();
        }
        return sendJson({ ok: true, status: "confirmed" }, 200, cors);
      }

      /* ---------------- PORTFOLIO PDF & ATTENDANCE CHECK ---------------- */
      if (method === "GET" && pathname === "/api/portfolio/pdf") {
        const year = String(url.searchParams.get("year") || tashkentDay().slice(0, 4)).slice(0, 4);
        const rowsRes = await env.DB.prepare("SELECT r.*, e.title, e.date FROM registrations r JOIN events e ON e.id = r.event_id WHERE r.user_id = ? AND r.attended = 1 AND e.date LIKE ? ORDER BY e.date DESC").bind(session.id, `${year}-%`).all();
        const eviRes = await env.DB.prepare("SELECT ev.* FROM evidence ev JOIN events e ON e.id = ev.event_id WHERE ev.user_id = ? AND e.date LIKE ?").bind(session.id, `${year}-%`).all();
        const rows = rowsRes.results || [];
        const eviRows = eviRes.results || [];
        const board = await computeLeaderboard(env.DB);
        const me = board.find(b => b.id === session.id) || { points: rows.length * 20 + eviRows.length * 15, level: "Faol Ishtirokchi" };
        const pdfBytes = generateAnnualPortfolioPdf({
          studentName: session.name, studentId: session.id, studentGroup: session.group_name, university: session.university,
          year, totalPoints: me.points, level: me.level,
          events: rows.map(r => ({ title: r.title, date: r.date, aiVerified: Boolean(r.ai_verified) })),
          evidenceCount: eviRows.length, aiVerifiedPhotos: eviRows.filter(x => x.ai_verified).length,
          portfolioCode: `PORT-${year}-${session.id.replace(/[^A-Z0-9]/g, "")}`
        });
        return new Response(pdfBytes, { status: 200, headers: { ...cors, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="Renesans-Ijtimoiy-Faollik-${year}.pdf"` } });
      }

      if (method === "GET" && pathname === "/api/attendance-check") {
        if (!["admin", "tutor", "organizer"].includes(session.role)) return sendError(403, "Ruxsat yo‘q.", cors);
        const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
        const stRes = q
          ? await env.DB.prepare("SELECT id, name, group_name, university, role, face_photo_url FROM users WHERE role = 'student' AND (lower(id) LIKE ? OR lower(name) LIKE ? OR lower(group_name) LIKE ?) ORDER BY name ASC LIMIT 20").bind(`%${q}%`, `%${q}%`, `%${q}%`).all()
          : await env.DB.prepare("SELECT id, name, group_name, university, role, face_photo_url FROM users WHERE role = 'student' ORDER BY name ASC LIMIT 20").all();
        const dossiers = [];
        for (const st of (stRes.results || [])) {
          const regs = (await env.DB.prepare("SELECT r.event_id, r.code, r.verify_code, r.attended, r.checked_at, r.ai_verified, r.ai_confidence, r.needs_document, r.used_at, e.title, e.date, e.time, e.end_time, o.number as order_number FROM registrations r JOIN events e ON e.id = r.event_id LEFT JOIN orders o ON o.event_id = r.event_id WHERE r.user_id = ? ORDER BY e.date DESC").bind(st.id).all()).results || [];
          const pRow = await env.DB.prepare("SELECT COUNT(*) as c FROM evidence WHERE user_id = ?").bind(st.id).first();
          dossiers.push({
            id: st.id, name: st.name, group: st.group_name, university: st.university,
            hasFaceId: Boolean(st.face_photo_url), photosCount: Number(pRow?.c || 0),
            attendedTotal: regs.filter(r => r.attended).length, registeredTotal: regs.length,
            records: regs.map(r => ({
              eventId: r.event_id, eventTitle: r.title, date: r.date, time: `${r.time} – ${r.end_time}`,
              ticketCode: r.code, verifyCode: r.verify_code, attended: Boolean(r.attended), checkedAt: r.checked_at,
              aiVerified: Boolean(r.ai_verified), aiConfidence: r.ai_confidence, needsDocument: Boolean(r.needs_document),
              orderNumber: r.order_number || "", nbUsedAt: r.used_at
            }))
          });
        }
        return sendJson({ students: dossiers }, 200, cors);
      }

      /* ---------------- PROFILE & NOTIFICATIONS ---------------- */
      if (method === "PATCH" && pathname === "/api/profile") {
        const { fields } = await parseBody(request);
        const nextSettings = fields.settings ? normalizeSettings({ ...normalizeSettings(session.settings_json), ...fields.settings }) : normalizeSettings(session.settings_json);
        const name = fields.name !== undefined ? String(fields.name).trim() : session.name;
        const group = fields.group !== undefined ? String(fields.group).trim() : session.group_name;
        const university = fields.university !== undefined ? String(fields.university).trim() : session.university;
        const telegram = fields.telegram !== undefined ? String(fields.telegram).trim().slice(0, 50) : session.telegram;
        const bio = fields.bio !== undefined ? String(fields.bio).trim().slice(0, 300) : session.bio;
        if (name.length < 3 || !UNIVERSITIES.includes(university)) return sendError(400, "Profil ma’lumotlari noto‘g‘ri.", cors);
        await env.DB.prepare("UPDATE users SET name = ?, group_name = ?, university = ?, telegram = ?, bio = ?, settings_json = ? WHERE id = ?")
          .bind(name, group, university, telegram, bio, JSON.stringify(nextSettings), session.id).run();
        return sendJson({ ok: true, settings: nextSettings }, 200, cors);
      }

      if (method === "POST" && pathname === "/api/notifications/read") {
        await env.DB.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").bind(session.id).run();
        return sendJson({ ok: true }, 200, cors);
      }

      /* ---------------- EVENTS CRUD & WORKFLOWS ---------------- */
      if (method === "POST" && pathname === "/api/events") {
        const { fields, files } = await parseBody(request);
        const v = validateEventPayload(fields, false);
        let coverUrl = "";
        if (files.cover && files.cover.size > 0) {
          const saved = await saveMedia(env.DB, files.cover, ["image/jpeg", "image/png", "image/webp"], 3 * 1024 * 1024);
          coverUrl = `media:${saved.id}`;
        }
        const id = uid("e");
        const status = session.role === "admin" ? "approved" : "pending";
        const now = new Date().toISOString();
        await env.DB.prepare("INSERT INTO events (id, title, category, date, time, end_time, location, university, scope, capacity, order_needed, team_enabled, team_max_size, target_groups, description, organizer, organizer_type, owner_id, status, review_note, reviewed_by, reviewed_at, cover_url, submitted_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?)")
          .bind(id, v.title, v.category, v.date, v.time, v.endTime, v.location, v.university, v.scope, v.capacity, v.orderNeeded ? 1 : 0, v.teamEnabled ? 1 : 0, v.teamMaxSize, v.targetGroups, v.description, v.organizer, v.organizerType, session.id, status, status === "approved" ? session.name : "", status === "approved" ? now : "", coverUrl, now, now).run();
        return sendJson({ ok: true, id, status }, 201, cors);
      }

      const evMatch = /^\/api\/events\/([^/]+)(?:\/([^/]+))?$/.exec(pathname);
      if (evMatch) {
        const eventId = decodeURIComponent(evMatch[1]);
        const sub = evMatch[2] || "";
        const ev = await env.DB.prepare("SELECT * FROM events WHERE id = ?").bind(eventId).first();
        if (!ev) return sendError(404, "Tadbir topilmadi.", cors);

        if (method === "PUT" && !sub) {
          if (!canManageEvent(session, ev)) return sendError(403, "Ruxsat yo‘q.", cors);
          const { fields, files } = await parseBody(request);
          const v = validateEventPayload(fields, true);
          let coverUrl = ev.cover_url;
          if (files.cover && files.cover.size > 0) {
            const saved = await saveMedia(env.DB, files.cover, ["image/jpeg", "image/png", "image/webp"], 3 * 1024 * 1024);
            coverUrl = `media:${saved.id}`;
          }
          const nextStatus = ev.status === "rejected" && session.role !== "admin" ? "pending" : ev.status;
          await env.DB.prepare("UPDATE events SET title=?, category=?, date=?, time=?, end_time=?, location=?, university=?, scope=?, capacity=?, order_needed=?, team_enabled=?, team_max_size=?, target_groups=?, description=?, organizer=?, organizer_type=?, cover_url=?, status=?, updated_at=? WHERE id=?")
            .bind(v.title, v.category, v.date, v.time, v.endTime, v.location, v.university, v.scope, v.capacity, v.orderNeeded ? 1 : 0, v.teamEnabled ? 1 : 0, v.teamMaxSize, v.targetGroups, v.description, v.organizer, v.organizerType, coverUrl, nextStatus, new Date().toISOString(), ev.id).run();
          return sendJson({ ok: true, status: nextStatus }, 200, cors);
        }

        if (method === "DELETE" && !sub) {
          if (!canManageEvent(session, ev)) return sendError(403, "Ruxsat yo‘q.", cors);
          await env.DB.prepare("DELETE FROM events WHERE id = ?").bind(ev.id).run();
          return sendJson({ ok: true }, 200, cors);
        }

        if (method === "POST" && sub === "photos") {
          if (ev.status !== "approved") return sendError(400, "Faqat tasdiqlangan tadbirga rasm yuklash mumkin.", cors);
          const { fields, files } = await parseBody(request);
          const saved = await saveMedia(env.DB, files.photo, ["image/jpeg", "image/png", "image/webp"], 5 * 1024 * 1024);
          const ref = `media:${saved.id}`;
          const photoId = uid("photo");
          await env.DB.prepare("INSERT INTO event_photos (id, event_id, uploader_id, uploader_name, file_path, caption, faces_count, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)")
            .bind(photoId, ev.id, session.id, session.name, ref, String(fields.caption || "").trim().slice(0, 300), new Date().toISOString()).run();
          const { validFaces, matchedUsers } = await indexPhotoFaces(env.DB, photoId, ev, fields.faces, session.id);
          return sendJson({ ok: true, photoId, url: mediaUrl(url.origin, ref), facesCount: validFaces, matchedUsers }, 201, cors);
        }

        if (method === "POST" && sub === "bookmark") {
          const ex = await env.DB.prepare("SELECT 1 FROM saved_events WHERE user_id = ? AND event_id = ?").bind(session.id, ev.id).first();
          if (ex) { await env.DB.prepare("DELETE FROM saved_events WHERE user_id = ? AND event_id = ?").bind(session.id, ev.id).run(); return sendJson({ ok: true, saved: false }, 200, cors); }
          await env.DB.prepare("INSERT INTO saved_events (user_id, event_id, created_at) VALUES (?, ?, ?)").bind(session.id, ev.id, new Date().toISOString()).run();
          return sendJson({ ok: true, saved: true }, 200, cors);
        }

        if (method === "POST" && sub === "join") {
          if (ev.status !== "approved" || eventEnded(ev)) return sendError(400, "Bu tadbirga ro‘yxat ochiq emas.", cors);
          if (ev.scope === "internal" && ev.university !== session.university && session.role !== "admin") return sendError(403, "Bu tadbir faqat mezbon universitet uchun.", cors);
          if (await env.DB.prepare("SELECT id FROM registrations WHERE event_id = ? AND user_id = ?").bind(ev.id, session.id).first()) return sendError(409, "Siz allaqachon ro‘yxatdan o‘tgansiz.", cors);
          const { fields } = await parseBody(request);
          const needsDoc = Boolean(fields.needsDocument);
          const teamName = ev.team_enabled ? String(fields.teamName || "").trim().slice(0, 60) : "";
          const teamMembers = ev.team_enabled ? String(fields.teamMembers || "").trim().slice(0, 240) : "";
          const cRow = await env.DB.prepare("SELECT COUNT(*) as c FROM registrations WHERE event_id = ?").bind(ev.id).first();
          if (Number(cRow?.c || 0) >= ev.capacity) {
            if (await env.DB.prepare("SELECT id FROM waitlist WHERE event_id = ? AND user_id = ?").bind(ev.id, session.id).first()) return sendError(409, "Siz allaqachon kutish ro‘yxatidasiz.", cors);
            await env.DB.prepare("INSERT INTO waitlist (id, event_id, user_id, needs_document, team_name, team_members, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
              .bind(uid("wl"), ev.id, session.id, needsDoc ? 1 : 0, teamName, teamMembers, new Date().toISOString()).run();
            const posRow = await env.DB.prepare("SELECT COUNT(*) as c FROM waitlist WHERE event_id = ?").bind(ev.id).first();
            return sendJson({ ok: true, waitlisted: true, position: Number(posRow?.c || 1) }, 200, cors);
          }
          const code = makeTicketCode();
          await env.DB.prepare("INSERT INTO registrations (id, event_id, user_id, name, student_id, group_name, university, participant_type, needs_document, team_name, team_members, code, verify_code, attended, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'Talaba', ?, ?, ?, ?, ?, 0, ?)")
            .bind(uid("r"), ev.id, session.id, session.name, session.id, session.group_name, session.university, needsDoc ? 1 : 0, teamName, teamMembers, code, makeVerifyCode(), new Date().toISOString()).run();
          await env.DB.prepare("DELETE FROM waitlist WHERE event_id = ? AND user_id = ?").bind(ev.id, session.id).run();
          await notify(env.DB, session.id, "success", "Ro‘yxatdan o‘tdingiz!", `“${ev.title}” tadbiriga chiptangiz: ${code}`, "#registrations");
          return sendJson({ ok: true, waitlisted: false, code }, 201, cors);
        }

        if (method === "POST" && sub === "waitlist-leave") {
          await env.DB.prepare("DELETE FROM waitlist WHERE event_id = ? AND user_id = ?").bind(ev.id, session.id).run();
          return sendJson({ ok: true }, 200, cors);
        }

        if (method === "POST" && sub === "cancel") {
          const reg = await env.DB.prepare("SELECT * FROM registrations WHERE event_id = ? AND user_id = ?").bind(ev.id, session.id).first();
          if (!reg) return sendError(404, "Ro‘yxatdan o‘tish topilmadi.", cors);
          if (reg.attended) return sendError(400, "Qatnashuv tasdiqlanganidan so‘ng bekor qilib bo‘lmaydi.", cors);
          await env.DB.prepare("DELETE FROM registrations WHERE id = ?").bind(reg.id).run();
          return sendJson({ ok: true, promoted: false }, 200, cors);
        }

        if (method === "POST" && sub === "request-doc") {
          await env.DB.prepare("UPDATE registrations SET needs_document = 1 WHERE event_id = ? AND user_id = ?").bind(ev.id, session.id).run();
          return sendJson({ ok: true }, 200, cors);
        }

        if (method === "POST" && sub === "decision") {
          if (session.role !== "admin") return sendError(403, "Faqat mas’ul qaror qabul qila oladi.", cors);
          const { fields } = await parseBody(request);
          const decision = fields.decision === "approved" ? "approved" : fields.decision === "rejected" ? "rejected" : "";
          const note = String(fields.note || "").trim().slice(0, 500);
          if (!decision || (decision === "rejected" && note.length < 5)) return sendError(400, "Qaror yoki sabab noto‘g‘ri.", cors);
          const now = new Date().toISOString();
          await env.DB.prepare("UPDATE events SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ? WHERE id = ?").bind(decision, note, session.name, now, now, ev.id).run();
          if (ev.owner_id) await notify(env.DB, ev.owner_id, decision === "approved" ? "success" : "warning", decision === "approved" ? "Tadbir tasdiqlandi!" : "Tadbir rad etildi", `“${ev.title}” — ${note || decision}`, "#manage");
          return sendJson({ ok: true }, 200, cors);
        }

        if (method === "GET" && sub === "roster") {
          if (!canManageEvent(session, ev)) return sendError(403, "Ruxsat yo‘q.", cors);
          const rRows = (await env.DB.prepare("SELECT * FROM registrations WHERE event_id = ? ORDER BY created_at ASC").bind(ev.id).all()).results || [];
          const wRows = (await env.DB.prepare("SELECT w.id, w.created_at, w.team_name, u.name, u.id as student_id, u.group_name, u.university FROM waitlist w JOIN users u ON u.id = w.user_id WHERE w.event_id = ? ORDER BY w.created_at ASC").bind(ev.id).all()).results || [];
          return sendJson({
            registrations: rRows.map(r => ({
              id: r.id, name: r.name, studentId: r.student_id, group: r.group_name, university: r.university,
              participantType: r.participant_type, needsDocument: Boolean(r.needs_document), teamName: r.team_name,
              teamMembers: r.team_members, code: r.code, verifyCode: r.verify_code, attended: Boolean(r.attended),
              checkedAt: r.checked_at, aiVerified: Boolean(r.ai_verified), aiConfidence: r.ai_confidence, usedAt: r.used_at
            })),
            waitlist: wRows
          }, 200, cors);
        }

        if (method === "POST" && (sub === "attendance" || sub === "checkin")) {
          if (!canManageEvent(session, ev)) return sendError(403, "Ruxsat yo‘q.", cors);
          const { fields } = await parseBody(request);
          const reg = sub === "checkin" || fields.ticket
            ? await env.DB.prepare("SELECT * FROM registrations WHERE event_id = ? AND upper(code) = ?").bind(ev.id, String(fields.ticket || "").trim().toUpperCase()).first()
            : await env.DB.prepare("SELECT * FROM registrations WHERE event_id = ? AND id = ?").bind(ev.id, String(fields.registrationId || "")).first();
          if (!reg) return sendError(404, "Ishtirokchi yoki chipta topilmadi.", cors);
          const present = sub === "checkin" ? true : Boolean(fields.present);
          await env.DB.prepare("UPDATE registrations SET attended = ?, checked_at = ? WHERE id = ?").bind(present ? 1 : 0, present ? new Date().toISOString() : null, reg.id).run();
          return sendJson({ ok: true, participant: { name: reg.name, studentId: reg.student_id, group: reg.group_name, code: reg.code, attended: present } }, 200, cors);
        }

        if (sub === "order") {
          if (method === "POST") {
            if (session.role !== "admin") return sendError(403, "Faqat mas’ul yuklay oladi.", cors);
            const { fields, files } = await parseBody(request);
            const number = String(fields.number || "").trim();
            const date = String(fields.date || "").trim();
            if (!number || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return sendError(400, "Buyruq raqami va sanasini kiriting.", cors);
            const saved = await saveMedia(env.DB, files.file, ["application/pdf"], 5 * 1024 * 1024);
            await env.DB.prepare("INSERT INTO orders (event_id, number, date, file_path, file_name, uploaded_by, uploaded_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(event_id) DO UPDATE SET number=excluded.number, date=excluded.date, file_path=excluded.file_path, file_name=excluded.file_name, uploaded_by=excluded.uploaded_by, uploaded_at=excluded.uploaded_at")
              .bind(ev.id, number, date, `media:${saved.id}`, saved.originalName, session.name, new Date().toISOString()).run();
            return sendJson({ ok: true }, 200, cors);
          }
          if (method === "GET") {
            if (session.role !== "admin") return sendError(403, "Ruxsat yo‘q.", cors);
            const order = await env.DB.prepare("SELECT * FROM orders WHERE event_id = ?").bind(ev.id).first();
            if (!order) return sendError(404, "Buyruq topilmadi.", cors);
            if (order.file_path && order.file_path.startsWith("media:")) {
              const m = await env.DB.prepare("SELECT data_base64 FROM media_files WHERE id = ?").bind(order.file_path.slice(6)).first();
              if (m) return new Response(base64ToBytes(m.data_base64), { status: 200, headers: { ...cors, "Content-Type": "application/pdf" } });
            }
            const pdf = generateCertificatePdf({ studentName: "Universitet buyrug'i", studentId: `BUYRUQ-${order.number}`, studentGroup: "Barcha ishtirokchilar", university: ev.university, eventTitle: ev.title, eventDate: ev.date, eventTime: ev.time, eventEndTime: ev.end_time, eventLocation: ev.location, orderNumber: order.number, orderDate: order.date, verifyCode: `ORDER-${order.number}-2026`, checkedAt: order.uploaded_at, ticketCode: "OFFICIAL-ORDER" });
            return new Response(pdf, { status: 200, headers: { ...cors, "Content-Type": "application/pdf" } });
          }
        }

        if (method === "GET" && sub === "certificate") {
          const reg = await env.DB.prepare("SELECT * FROM registrations WHERE event_id = ? AND user_id = ?").bind(ev.id, session.id).first();
          const order = await env.DB.prepare("SELECT * FROM orders WHERE event_id = ?").bind(ev.id).first();
          if (!reg || !reg.attended || !reg.needs_document || !order) return sendError(400, "Shaxsiy NB PDF hali tayyor emas.", cors);
          const pdf = generateCertificatePdf({
            studentName: reg.name, studentId: reg.student_id, studentGroup: reg.group_name, university: reg.university,
            eventTitle: ev.title, eventDate: ev.date, eventTime: ev.time, eventEndTime: ev.end_time, eventLocation: ev.location,
            orderNumber: order.number, orderDate: order.date, verifyCode: reg.verify_code, checkedAt: reg.checked_at,
            ticketCode: reg.code, aiVerified: Boolean(reg.ai_verified), aiConfidence: reg.ai_confidence
          });
          return new Response(pdf, { status: 200, headers: { ...cors, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="NB-${reg.verify_code}.pdf"` } });
        }

        if (method === "POST" && sub === "announcements") {
          if (!canManageEvent(session, ev)) return sendError(403, "Ruxsat yo‘q.", cors);
          const { fields } = await parseBody(request);
          const title = String(fields.title || "").trim(), body = String(fields.body || "").trim();
          if (title.length < 3 || body.length < 5) return sendError(400, "Sarlavha va matnni kiriting.", cors);
          await env.DB.prepare("INSERT INTO announcements (id, event_id, author_id, author_name, title, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .bind(uid("ann"), ev.id, session.id, session.name, title.slice(0, 120), body.slice(0, 1000), new Date().toISOString()).run();
          return sendJson({ ok: true, notified: 0 }, 201, cors);
        }

        if (method === "POST" && sub === "comments") {
          const { fields } = await parseBody(request);
          const body = String(fields.body || "").trim();
          if (body.length < 2 || body.length > 600) return sendError(400, "Izoh 2–600 belgi bo‘lsin.", cors);
          await env.DB.prepare("INSERT INTO comments (id, event_id, user_id, user_name, user_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .bind(uid("c"), ev.id, session.id, session.name, session.role, body, new Date().toISOString()).run();
          return sendJson({ ok: true }, 201, cors);
        }

        if (method === "POST" && sub === "reviews") {
          const reg = await env.DB.prepare("SELECT id FROM registrations WHERE event_id = ? AND user_id = ? AND attended = 1").bind(ev.id, session.id).first();
          if (!reg) return sendError(403, "Faqat qatnashganlar baho bera oladi.", cors);
          const { fields } = await parseBody(request);
          const rating = Number(fields.rating), comment = String(fields.comment || "").trim().slice(0, 600);
          if (!Number.isInteger(rating) || rating < 1 || rating > 5) return sendError(400, "Baho 1–5 bo‘lsin.", cors);
          await env.DB.prepare("INSERT INTO reviews (id, event_id, user_id, user_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(event_id, user_id) DO UPDATE SET rating=excluded.rating, comment=excluded.comment, created_at=excluded.created_at")
            .bind(uid("rev"), ev.id, session.id, session.name, rating, comment, new Date().toISOString()).run();
          return sendJson({ ok: true }, 201, cors);
        }

        if (method === "POST" && sub === "report") {
          const reg = await env.DB.prepare("SELECT * FROM registrations WHERE event_id = ? AND user_id = ? AND attended = 1").bind(ev.id, session.id).first();
          if (!reg) return sendError(403, "Avval qatnashuvingiz tasdiqlangan bo‘lishi kerak.", cors);
          const { fields, files } = await parseBody(request);
          const note = String(fields.note || "").trim();
          if (note.length < 15) return sendError(400, "Kamida 15 belgili izoh yozing.", cors);
          const saved = await saveMedia(env.DB, files.file, ["image/jpeg", "image/png", "image/webp"], 5 * 1024 * 1024);
          const ref = `media:${saved.id}`;
          let aiVerified = 0, aiConfidence = 0, sharedPhotoId = "";
          if (fields.faces) {
            let facesArr = [];
            try { facesArr = JSON.parse(fields.faces); } catch {}
            const myDesc = parseDescriptor(session.face_descriptor_json);
            if (myDesc && Array.isArray(facesArr)) {
              for (const f of facesArr) {
                const d = parseDescriptor(f?.descriptor);
                if (!d) continue;
                const dist = euclideanDistance(myDesc, d);
                if (dist <= MATCH_THRESHOLD) { const conf = distanceToConfidence(dist); if (conf > aiConfidence) { aiVerified = 1; aiConfidence = conf; } }
              }
            }
            if (Array.isArray(facesArr) && facesArr.length > 0) {
              sharedPhotoId = uid("photo");
              await env.DB.prepare("INSERT INTO event_photos (id, event_id, uploader_id, uploader_name, file_path, caption, faces_count, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)")
                .bind(sharedPhotoId, ev.id, session.id, session.name, ref, note.slice(0, 180), new Date().toISOString()).run();
              await indexPhotoFaces(env.DB, sharedPhotoId, ev, facesArr, session.id);
            }
          }
          if (aiVerified) {
            await env.DB.prepare("UPDATE registrations SET ai_verified = 1, ai_confidence = MAX(ai_confidence, ?), ai_photo_url = ? WHERE id = ?").bind(aiConfidence, ref, reg.id).run();
          }
          await env.DB.prepare("INSERT INTO evidence (id, registration_id, event_id, user_id, mime_type, file_path, note, ai_verified, ai_confidence, source_photo_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(uid("media"), reg.id, ev.id, session.id, saved.mime, ref, note, aiVerified, aiConfidence, sharedPhotoId, new Date().toISOString()).run();
          return sendJson({ ok: true, aiVerified: Boolean(aiVerified), aiConfidence, otherMatchesCount: 0 }, 201, cors);
        }
      }

      const photoDel = /^\/api\/photos\/([^/]+)$/.exec(pathname);
      if (method === "DELETE" && photoDel) {
        const ph = await env.DB.prepare("SELECT * FROM event_photos WHERE id = ?").bind(decodeURIComponent(photoDel[1])).first();
        if (!ph || (ph.uploader_id !== session.id && session.role !== "admin")) return sendError(403, "Ruxsat yo‘q.", cors);
        await env.DB.prepare("DELETE FROM event_photos WHERE id = ?").bind(ph.id).run();
        return sendJson({ ok: true }, 200, cors);
      }

      const eviDel = /^\/api\/evidence\/([^/]+)$/.exec(pathname);
      if (method === "DELETE" && eviDel) {
        const item = await env.DB.prepare("SELECT * FROM evidence WHERE id = ?").bind(decodeURIComponent(eviDel[1])).first();
        if (!item || (item.user_id !== session.id && session.role !== "admin")) return sendError(403, "Ruxsat yo‘q.", cors);
        await env.DB.prepare("DELETE FROM evidence WHERE id = ?").bind(item.id).run();
        return sendJson({ ok: true }, 200, cors);
      }

      if (method === "POST" && pathname === "/api/verify") {
        if (!["admin", "tutor"].includes(session.role)) return sendError(403, "Ruxsat yo‘q.", cors);
        const { fields } = await parseBody(request);
        const code = String(fields.code || "").trim().toUpperCase();
        const studentId = String(fields.studentId || "").trim().toUpperCase();
        const row = await env.DB.prepare("SELECT r.*, e.title, e.date, e.time, e.end_time, o.number as order_number, o.date as order_date FROM registrations r JOIN events e ON e.id = r.event_id LEFT JOIN orders o ON o.event_id = r.event_id WHERE upper(r.verify_code) = ?").bind(code).first();
        if (!row || !row.attended || !row.order_number) return sendError(404, "Bunday tasdiqlangan NB kodi topilmadi.", cors);
        if (row.student_id.toUpperCase() !== studentId) return sendError(403, `DIQQAT! Bu shtrix-kod boshqa talabaga (${row.student_id}) tegishli!`, cors);
        return sendJson({
          name: row.name, studentId: row.student_id, group: row.group_name, university: row.university,
          title: row.title, date: row.date, time: row.time, endTime: row.end_time, number: row.order_number,
          orderDate: row.order_date, aiVerified: Boolean(row.ai_verified), aiConfidence: row.ai_confidence,
          usedAt: row.used_at, redeemedBy: row.redeemed_by
        }, 200, cors);
      }

      if (method === "POST" && pathname === "/api/redeem") {
        if (!["admin", "tutor"].includes(session.role)) return sendError(403, "Ruxsat yo‘q.", cors);
        const { fields } = await parseBody(request);
        const code = String(fields.code || "").trim().toUpperCase();
        const studentId = String(fields.studentId || "").trim().toUpperCase();
        const row = await env.DB.prepare("SELECT * FROM registrations WHERE upper(verify_code) = ? AND upper(student_id) = ?").bind(code, studentId).first();
        if (!row || !row.attended) return sendError(404, "Hujjat topilmadi.", cors);
        if (row.used_at) return sendError(409, "Bu NB hujjati allaqachon 1 marta qabul qilingan!", cors);
        const now = new Date().toISOString();
        await env.DB.prepare("UPDATE registrations SET used_at = ?, redeemed_by = ? WHERE id = ?").bind(now, session.name, row.id).run();
        return sendJson({ ok: true, usedAt: now }, 200, cors);
      }

      return sendError(404, "API manzili topilmadi.", cors);
    } catch (err) {
      const status = err?.status || 500;
      return sendError(status, err?.message || "Ichki server xatosi.", cors);
    }
  }
};
