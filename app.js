/* Renesans Tadbirlar 2.0 — Full-Stack Campus Web Platform with Real AI Face Recognition */
"use strict";

const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  university: '<path d="m3 9 9-6 9 6M4 10h16M6 11v7m6-7v7m6-7v7M3 21h18M4 18h16"/><path d="M12 3V1"/>',
  ticket: '<path d="M4 5h16a1 1 0 0 1 1 1v3a3 3 0 0 0 0 6v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a3 3 0 0 0 0-6V6a1 1 0 0 1 1-1zM15 5v2m0 3v4m0 3v2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h2m4 0h2m-8 3h2"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5"/>',
  "plus-square": '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8M8 12h8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/>',
  sparkles: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM20 2v4m-2-2h4"/>',
  "arrow-up-right": '<path d="M7 17 17 7M7 7h10v10"/>',
  "arrow-right": '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  "arrow-down": '<path d="M12 4v16m-6-6 6 6 6-6"/>',
  chevrons: '<path d="m8 9 4-4 4 4m-8 6 4 4 4-4"/>',
  "chevron-right": '<path d="m9 5 7 7-7 7"/>',
  "chevron-left": '<path d="m15 5-7 7 7 7"/>',
  "chevron-down": '<path d="m6 9 6 6 6-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v5h16v-5"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"/>',
  science: '<path d="M9 3h6M10 3v7l-6 9a1.5 1.5 0 0 0 1.3 2h13.4a1.5 1.5 0 0 0 1.3-2l-6-9V3M7 15h10"/>',
  music: '<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="18" cy="16" rx="3" ry="3"/>',
  trophy: '<path d="M8 3h8v6a4 4 0 0 1-8 0V3zM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4M12 13v5M8 21h8M9 18h6"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  leaf: '<path d="M20 3C9 2 3 7 5 14s13 8 15-11zM4 21 16 9"/>',
  refresh: '<path d="M20 8a8 8 0 0 0-14-3L3 8m0-5v5h5M4 16a8 8 0 0 0 14 3l3-3m0 5v-5h-5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  moon: '<path d="M20.8 13.2A8.8 8.8 0 0 1 10.8 3a9 9 0 1 0 10 10.2z"/>',
  monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  bookmark: '<path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4.5L5 21V5a1 1 0 0 1 1-1z"/>',
  settings: '<path d="m9.5 3-.7 2.5-2 .9-2.4-.7L2 9.8l1.8 1.8v2.1L2 15.5l2.4 4.1 2.4-.7 2 .9.7 2.2h5l.7-2.2 2-.9 2.4.7 2.4-4.1-1.8-1.8v-2.1L22 9.8l-2.4-4.1-2.4.7-2-.9-.7-2.5z"/><circle cx="12" cy="12.5" r="3"/>',
  alert: '<path d="m12 3 10 18H2zM12 9v5m0 3h.01"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  chart: '<path d="M3 3v18h18M7 16v-5M12 16V7M17 16v-8"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM17 17h4v4h-4zM14 20h1M20 14h1"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4m0-11-6.8 4"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>',
  megaphone: '<path d="m3 11 18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>'
};

const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.calendar}</svg>`;
const $ = sel => document.querySelector(sel);
const h = val => String(val ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const normalize = val => String(val || "").toLowerCase().replace(/[‘’ʻʼ']/g, "").trim();

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const CATEGORIES = [
  { id: "all", label: "Barchasi", icon: "grid" },
  { id: "tech", label: "Texnologiya", icon: "code" },
  { id: "science", label: "Ilm-fan", icon: "science" },
  { id: "culture", label: "Madaniyat", icon: "music" },
  { id: "sport", label: "Sport", icon: "trophy" },
  { id: "volunteer", label: "Ko‘ngillilik", icon: "leaf" }
];
const ROLE_NAMES = { student: "Talaba", organizer: "Tashkilotchi", tutor: "Tyutor", admin: "Mas’ul", guest: "Mehmon" };
const DISPLAY_NAMES = {
  events: "Tadbirlar",
  "ai-assistant": "Renesans AI Yordamchi",
  gallery: "Rasmlar",
  registrations: "Mening ishtirokim",
  calendar: "Taqvim",
  saved: "Saqlanganlar",
  documents: "NB Hujjatlarim",
  portfolio: "Ijtimoiy faollik portfeli",
  leaderboard: "Reyting jadvali",
  create: "Tyutor / Tadbir arizasi",
  manage: "Tadbirlarim & Check-in",
  "attendance-check": "Davomat & NB tekshiruv",
  review: "Mas’ul paneli",
  analytics: "Analitika",
  settings: "Sozlamalar"
};
const EVENT_PHOTOS = { tech: "assets/hackathon.webp", science: "assets/science.webp", culture: "assets/quiz.webp", sport: "assets/chess.webp", volunteer: "assets/volunteers.webp" };

const main = $("#main");
const dialog = $("#appDialog");
const systemTheme = window.matchMedia?.("(prefers-color-scheme: dark)");

let state = {
  authenticated: false,
  csrf: "",
  profile: null,
  role: "guest",
  settings: { theme: "light", defaultView: "grid", ownUniversity: false, reducedMotion: false },
  universities: [],
  events: [],
  registrations: [],
  waitlist: [],
  orders: {},
  evidence: [],
  gallery: [],
  aiMatches: [],
  savedEventIds: [],
  notifications: [],
  leaderboard: [],
  analytics: null
};

let filters = { search: "", university: "all", scope: "all", category: "all", status: "upcoming", sort: "date", view: "grid", limit: 9 };
let galleryFilterEventId = "all";
let attendanceQuery = "";
let reviewTab = "pending";
let portfolioYear = "";
let calendarYearMonth = null;
let activeCameraStream = null;
let activeScannerTimer = null;

function tashkentTodayStr() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
function parseYmd(ymd) {
  const [y, m, d] = String(ymd || tashkentTodayStr()).split("-").map(Number);
  return { y, m, d };
}
function dateText(ymd, withYear = false) {
  const { y, m, d } = parseYmd(ymd);
  return `${d} ${MONTHS[m - 1] || ""}${withYear ? " " + y : ""}`;
}
function dateParts(ymd) {
  const { m, d } = parseYmd(ymd);
  return { day: String(d).padStart(2, "0"), month: MONTHS[m - 1] || "" };
}
function formatDateTime(iso) {
  if (!iso) return "";
  try { return new Intl.DateTimeFormat("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)); }
  catch { return iso.slice(0, 16); }
}
function initials(name) {
  return String(name || "ME").trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("").toUpperCase() || "ME";
}
function categoryOf(id) { return CATEGORIES.find(c => c.id === id) || CATEGORIES[1]; }
function eventById(id) { return state.events.find(e => e.id === id); }
function registrationFor(eventId) { return state.registrations.find(r => r.eventId === eventId); }
function waitlistFor(eventId) { return state.waitlist.find(w => w.eventId === eventId); }
function eventEnded(ev) { return new Date(`${ev.date}T${ev.endTime}:00+05:00`).getTime() <= Date.now(); }
function canJoin(ev) {
  if (!ev || ev.status !== "approved" || eventEnded(ev)) return false;
  if (registrationFor(ev.id)) return false;
  if (state.authenticated && ev.scope === "internal" && ev.university !== state.profile.university && state.role !== "admin") return false;
  return true;
}
function getStoredApiBase() {
  try {
    const qs = new URLSearchParams(location.search);
    const fromQs = qs.get("api");
    if (fromQs !== null) {
      const clean = fromQs.trim().replace(/\/+$/, "");
      if (clean) localStorage.setItem("renesans_api_base", clean);
      else localStorage.removeItem("renesans_api_base");
      return clean;
    }
    const stored = String(localStorage.getItem("renesans_api_base") || "").trim().replace(/\/+$/, "");
    if (stored) return stored;
    return String(window.RENESANS_API_BASE || "").trim().replace(/\/+$/, "");
  } catch {
    return String(window.RENESANS_API_BASE || "").trim().replace(/\/+$/, "");
  }
}

function getStoredGeminiKey() {
  try { return String(localStorage.getItem("renesans_gemini_key") || "").trim(); } catch { return ""; }
}
function setStoredGeminiKey(k) {
  try {
    if (k) localStorage.setItem("renesans_gemini_key", k.trim());
    else localStorage.removeItem("renesans_gemini_key");
  } catch {}
}

let aiChatHistory = [
  { role: "model", text: "Assalomu alaykum! Men Renesans AI Yordamchisiman (Gemini). Universitet tadbirlari, QR chipta, NB hujjati yoki ijtimoiy faollik ballari haqida istalgan savolingizni bering!" }
];
let aiChatBusy = false;

async function callDirectGemini(promptText, systemPrompt = "") {
  const key = getStoredGeminiKey();
  if (!key) throw new Error("Gemini API kaliti ulanmagan.");
  const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash"];
  let lastErr = "Gemini javob bermadi";
  for (const model of models) {
    const body = {
      contents: [{ role: "user", parts: [{ text: promptText }] }],
      generationConfig: { maxOutputTokens: 700 }
    };
    if (systemPrompt) body.systemInstruction = { parts: [{ text: systemPrompt }] };
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body)
    });
    if (res.ok) {
      const data = await res.json();
      const txt = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("\n").trim();
      if (txt) return { reply: txt, model };
    } else {
      const j = await res.json().catch(() => null);
      lastErr = j?.error?.message || `HTTP ${res.status}`;
      if (res.status === 401 || res.status === 403) break;
    }
  }
  throw new Error(lastErr);
}

function getStoredToken() {
  try { return localStorage.getItem("renesans_api_token") || ""; } catch { return ""; }
}

function setStoredToken(token) {
  try {
    if (token) localStorage.setItem("renesans_api_token", token);
    else localStorage.removeItem("renesans_api_token");
  } catch {}
}

let apiBase = getStoredApiBase();
let useStaticApi = !apiBase && Boolean(window.RenesansStaticAPI?.shouldUseStaticMode?.());

function mediaUrl(pathOrUrl) {
  if (!pathOrUrl) return "";
  if (/^(https?:|data:|blob:)/i.test(pathOrUrl)) return pathOrUrl;
  if (apiBase && pathOrUrl.startsWith("/uploads/")) return apiBase + pathOrUrl;
  return pathOrUrl;
}

function coverSrc(ev, hero = false) {
  if (hero) return "assets/campus-hero.webp";
  if (ev.coverUrl) return mediaUrl(ev.coverUrl);
  if (ev.id === "e6") return "assets/music.webp";
  return EVENT_PHOTOS[ev.category] || "assets/quiz.webp";
}
function visualMarkup(ev, hero = false) {
  const loading = hero ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
  return `<img class="event-photo" src="${h(coverSrc(ev, hero))}" alt="" ${loading}>`;
}

function toast(message, type = "success") {
  const node = document.createElement("div");
  node.className = `toast ${type}`;
  node.setAttribute("role", type === "error" ? "alert" : "status");
  node.innerHTML = `${icon(type === "error" ? "alert" : "check-circle")}<span>${h(message)}</span>`;
  $("#toastRegion").append(node);
  setTimeout(() => node.remove(), 5500);
}

async function api(path, options = {}) {
  const { body, method = body === undefined ? "GET" : "POST", binary = false } = options;
  if (useStaticApi && window.RenesansStaticAPI) {
    return window.RenesansStaticAPI.handle(path, { body, method, binary });
  }
  const headers = {};
  let payload = body;
  if (body !== undefined && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const bearer = getStoredToken();
  if (bearer) headers["Authorization"] = `Bearer ${bearer}`;
  if (method !== "GET" && state.csrf) headers["X-CSRF-Token"] = state.csrf;
  const fullUrl = apiBase ? apiBase + path : path;
  let res;
  try {
    res = await fetch(fullUrl, { method, credentials: apiBase ? "omit" : "same-origin", cache: "no-store", headers, body: payload });
  } catch {
    if (!apiBase && window.RenesansStaticAPI && path === "/api/state") {
      useStaticApi = true;
      return window.RenesansStaticAPI.handle(path, { body, method, binary });
    }
    throw new Error("Serverga ulanib bo‘lmadi. Aloqani yoki Backend API manzilini tekshiring.");
  }
  if (!apiBase && window.RenesansStaticAPI && path === "/api/state" && (!res.ok || !(res.headers.get("content-type") || "").includes("application/json"))) {
    useStaticApi = true;
    return window.RenesansStaticAPI.handle(path, { body, method, binary });
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Amalni bajarib bo‘lmadi.");
  }
  return binary ? res.blob() : res.json();
}

function saveBlob(blob, filename) {
  if (window.RenesansNative?.saveBase64File) {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = String(reader.result || "").split(",")[1] || "";
      window.RenesansNative.saveBase64File(base64, filename, blob.type || "application/octet-stream");
    };
    reader.readAsDataURL(blob);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function stopCameras() {
  if (activeScannerTimer) { clearInterval(activeScannerTimer); activeScannerTimer = null; }
  if (activeCameraStream) {
    activeCameraStream.getTracks().forEach(t => t.stop());
    activeCameraStream = null;
  }
}

function showDialog(html) {
  stopCameras();
  $("#dialogContent").innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function closeDialog() { stopCameras(); if (dialog.open) dialog.close(); }

function modalHead(title, desc = "") {
  return `<div class="dialog-head">
    <div><h1 id="dialogTitle">${h(title)}</h1>${desc ? `<p>${h(desc)}</p>` : ""}</div>
    <button type="button" class="icon-button" data-action="close" aria-label="Oynani yopish">${icon("x")}</button>
  </div>`;
}
function pageHeading(title, desc, actionsHtml = "") {
  return `<div class="page-heading">
    <div><p class="eyebrow">RENESANS TADBIRLAR</p><h1>${h(title)}</h1><p>${h(desc)}</p></div>
    ${actionsHtml ? `<div class="heading-actions">${actionsHtml}</div>` : ""}
  </div>`;
}
function emptyState(title, text, actionHtml = "") {
  return `<div class="empty-state">${icon("calendar")}<h3>${h(title)}</h3><p>${h(text)}</p>${actionHtml}</div>`;
}
function statusMarkup(status) {
  const map = { approved: ["Tasdiqlangan", "check"], pending: ["Ko‘rib chiqilmoqda", "clock"], rejected: ["Rad etilgan", "x"] };
  const [label, ic] = map[status] || [status, "info"];
  return `<span class="status-badge ${h(status)}">${icon(ic)}${h(label)}</span>`;
}
function universityOptions(selected = "") {
  return state.universities.map(u => `<option value="${h(u)}"${u === selected ? " selected" : ""}>${h(u)}</option>`).join("");
}
function resolvedTheme() {
  const t = state.settings?.theme || "light";
  return t === "system" ? (systemTheme?.matches ? "dark" : "light") : t;
}
function applyPreferences() {
  const dark = resolvedTheme() === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.dataset.reducedMotion = String(Boolean(state.settings?.reducedMotion));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b1222" : "#f4f7fc");
  const toggle = $("#themeToggle");
  if (toggle) {
    const label = dark ? "Oq rejimga o‘tish" : "Qora rejimga o‘tish";
    toggle.innerHTML = icon(dark ? "sun" : "moon");
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }
}

async function refreshState(firstBoot = false) {
  const data = await api("/api/state");
  const prevUser = state.profile?.id;
  state = data;
  if (firstBoot || prevUser !== state.profile?.id) {
    filters.view = state.settings.defaultView || "grid";
    filters.university = state.settings.ownUniversity && state.profile ? state.profile.university : "all";
  }
  applyPreferences();
  render();
}

function hydrateIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach(node => { node.innerHTML = icon(node.dataset.icon); });
}
function routeName() {
  let r = location.hash.slice(1).split("?")[0];
  if (r === "ai-photos") r = "gallery";
  return Object.hasOwn(DISPLAY_NAMES, r) ? r : "events";
}

function updateChrome() {
  const p = state.profile;
  const auth = state.authenticated;
  const role = state.role;

  $("#sidebarName").textContent = p ? p.name : "Mehmon";
  $("#sidebarGroup").textContent = p ? `${p.group || p.id} · ${ROLE_NAMES[p.role] || p.role}` : "Tizimga kiring";
  $("#sidebarUnivHint").textContent = p ? p.university : "Barcha universitetlar";
  $("#sidebarAvatar").textContent = initials(p?.name || "ME");
  $("#topbarAvatar").textContent = initials(p?.name || "ME");
  $("#topbarAvatar").hidden = !auth;
  $("#topbarNotifBtn").hidden = !auth;
  $("#topbarAuthBtn").hidden = auth;
  $("#topbarRegisterBtn").hidden = auth;

  const pill = $("#rolePill");
  if (pill) {
    pill.hidden = !auth;
    if (p) pill.textContent = `${ROLE_NAMES[p.role] || p.role} · ${p.id}`;
  }

  // Real RBAC visibility for sidebar sections
  const canCheckAttendance = auth && ["admin", "tutor", "organizer"].includes(role);
  const isAdmin = auth && role === "admin";
  if ($("#navAttendance")) $("#navAttendance").hidden = !canCheckAttendance;
  if ($("#navReview")) $("#navReview").hidden = !isAdmin;
  if ($("#navManage")) $("#navManage").hidden = !auth;

  const regCount = $("#registrationCount");
  const totalJoined = state.registrations.length + state.waitlist.length;
  regCount.textContent = totalJoined;
  regCount.hidden = totalJoined === 0;

  const savedCount = $("#savedCount");
  savedCount.textContent = state.savedEventIds.length;
  savedCount.hidden = state.savedEventIds.length === 0;

  const pendingAi = (state.aiMatches || []).filter(m => m.status === "ai_matched").length;
  const aiBadge = $("#aiMatchCount");
  aiBadge.textContent = pendingAi;
  aiBadge.hidden = pendingAi === 0;

  $("#pendingDot").hidden = !isAdmin || !state.events.some(e => e.status === "pending");

  const unread = state.notifications.filter(n => !n.isRead).length;
  const notifCount = $("#notificationCount");
  notifCount.textContent = unread > 9 ? "9+" : unread;
  notifCount.hidden = unread === 0;
}

function closeMobileMenu() {
  $("#sidebar").classList.remove("open");
  $("#mobileScrim").hidden = true;
  $("#mobileMenu").setAttribute("aria-expanded", "false");
}

function render() {
  const route = routeName();
  updateChrome();
  document.querySelectorAll("[data-route]").forEach(a => {
    const active = a.dataset.route === route;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  $("#breadcrumbText").textContent = DISPLAY_NAMES[route];
  document.title = `${DISPLAY_NAMES[route]} — Renesans Tadbirlar`;

  const renderers = {
    events: renderEvents,
    "ai-assistant": renderAiAssistant,
    gallery: renderAiPhotos,
    registrations: renderRegistrations,
    calendar: renderCalendar,
    saved: renderSaved,
    documents: renderDocuments,
    portfolio: renderPortfolio,
    leaderboard: renderLeaderboard,
    create: renderCreate,
    manage: renderManage,
    "attendance-check": renderAttendanceCheck,
    review: renderReview,
    analytics: renderAnalytics,
    settings: renderSettings
  };
  renderers[route]();
  closeMobileMenu();
}

function renderAiAssistant() {
  const hasServerAi = Boolean(!useStaticApi && state.aiConfigured);
  const hasLocalKey = Boolean(getStoredGeminiKey());
  const isLive = hasServerAi || hasLocalKey;
  const quickQuestions = [
    "Yaqin kunlarda qanday tadbirlar bor?",
    "Shaxsiy shtrix-kodli NB hujjatini qanday olaman?",
    "Ijtimoiy faollik ballari va darajalar qanday hisoblanadi?",
    "AI yuz tanish orqali rasmlarimni qanday topaman?"
  ];
  main.innerHTML = pageHeading(
    "Renesans AI Yordamchi",
    "Gemini AI asosida ishlaydigan aqlli kampus maslahatchisi — tadbirlar tavsiyasi, NB qoidalari va ariza matnlarini yozishda yordam beradi.",
    `<span class="ai-status-pill ${isLive ? "verified" : ""}">${icon("sparkles")}${isLive ? (hasServerAi ? "Gemini AI Live (Server)" : "Gemini AI Live (Shaxsiy kalit)") : "Gemini AI ulanmagan"}</span>`
  ) + `
    <section class="ai-chat-shell">
      ${!isLive ? `<div class="info-banner warning">${icon("alert")}<span><strong>Gemini AI API hali ulanmagan.</strong> Umumiy serverda <code>GEMINI_API_KEY</code> sozlangach avtomatik ishlaydi, yoki quyida o‘zingizning bepul Google AI Studio kalitingizni kiritib hoziroq ishlatishingiz mumkin.</span></div>
      <form id="localGeminiKeyForm" class="ai-chat-form" style="flex-wrap:wrap">
        <input name="geminiKey" type="password" placeholder="AIza... (Google AI Studio bepul kaliti)" required minlength="20">
        <button type="submit" class="button button-primary button-small">Kalitni ulash</button>
        <a class="button button-light button-small" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Bepul kalit olish</a>
      </form>` : ""}
      <div class="ai-quick-prompts">
        ${quickQuestions.map(q => `<button type="button" class="button button-light button-small" data-action="ai-quick-ask" data-q="${h(q)}">${h(q)}</button>`).join("")}
      </div>
      <div class="ai-chat-messages" id="aiChatMessages">
        ${aiChatHistory.map(m => `<div class="ai-msg ${m.role === "user" ? "user" : "model"}">${h(m.text)}</div>`).join("")}
        ${aiChatBusy ? `<div class="ai-msg model">Gemini AI javob yozmoqda...</div>` : ""}
      </div>
      <form id="aiChatForm" class="ai-chat-form">
        <input id="aiChatInput" name="message" type="text" placeholder="Tadbirlar, NB hujjati yoki portfel haqida savol yozing..." required maxlength="1000" ${aiChatBusy ? "disabled" : ""}>
        <button type="submit" class="button button-primary" ${aiChatBusy ? "disabled" : ""}>${icon("sparkles")}Yuborish</button>
      </form>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <small style="color:var(--subtle)">Powered by Google Gemini Flash API</small>
        <div style="display:flex;gap:8px">
          ${hasLocalKey ? `<button type="button" class="text-link" data-action="clear-gemini-key">Shaxsiy kalitni uzish</button>` : ""}
          <button type="button" class="text-link" data-action="clear-ai-chat">Suhbatni tozalash</button>
        </div>
      </div>
    </section>`;
  const box = $("#aiChatMessages");
  if (box) box.scrollTop = box.scrollHeight;
}

async function sendAiChatMessage(text) {
  const clean = String(text || "").trim();
  if (!clean || aiChatBusy) return;
  aiChatHistory.push({ role: "user", text: clean });
  aiChatBusy = true;
  renderAiAssistant();
  try {
    let replyText = "";
    if (!useStaticApi && state.aiConfigured) {
      const res = await api("/api/ai/chat", { body: { message: clean, history: aiChatHistory.slice(-8, -1) } });
      replyText = res.reply;
    } else if (getStoredGeminiKey()) {
      const evSummary = (state.events || []).filter(e => e.status === "approved").slice(0, 10)
        .map(e => `- ${e.title} (${e.date} ${e.time}, ${e.location}, ${e.university})`).join("\n");
      const sys = `Sen Renesans Tadbirlar 2.0 universitet platformasining AI Yordamchisisan. O'zbek (lotin) tilida qisqa va aniq javob ber. Joriy tadbirlar:\n${evSummary}`;
      const res = await callDirectGemini(clean, sys);
      replyText = res.reply;
    } else {
      throw new Error("Gemini AI API ulanmagan. Tepadan API kalitni ulang yoki jonli serverga ulaning.");
    }
    aiChatHistory.push({ role: "model", text: replyText });
  } catch (err) {
    aiChatHistory.push({ role: "model", text: "⚠️ " + (err?.message || "AI bilan aloqa uzildi.") });
  } finally {
    aiChatBusy = false;
    if (routeName() === "ai-assistant") renderAiAssistant();
  }
}

/* =========================== AI FACE RECOGNITION & "SIZ TUSHIB QOLGAN RASMLAR" =========================== */
function renderAiPhotos() {
  if (!state.authenticated) return renderAuthPrompt("Rasmlar", "Tadbirlardagi umumiy rasmlar va siz tushgan rasmlarni avtomatik topish bo‘limi.");
  const p = state.profile;
  const pendingMatches = (state.aiMatches || []).filter(m => m.status === "ai_matched");
  const confirmedMatches = (state.aiMatches || []).filter(m => m.status === "confirmed");
  const approved = state.events.filter(e => e.status === "approved");
  const galleryItems = galleryFilterEventId === "all" ? state.gallery : state.gallery.filter(g => g.eventId === galleryFilterEventId);

  main.innerHTML = pageHeading("Rasmlar",
    "Tadbirdagi rasmlarni yuklang — boshqalar yuklagan guruh rasmlaridan siz tushgan rasmlar avtomatik topiladi.",
    `<button type="button" class="button button-primary" data-action="open-gallery-upload">${icon("upload")}Tadbir rasmini yuklash</button>`) +

    // 1. Face ID Profile Card
    `<section class="ai-hero-card">
      <div class="face-avatar-box">
        ${p.faceEnrolled && p.facePhotoUrl ? `<img src="${h(mediaUrl(p.facePhotoUrl))}" alt="Mening suratim">` : icon("camera")}
      </div>
      <div>
        <span class="ai-status-pill ${p.faceEnrolled ? "verified" : ""}">${icon(p.faceEnrolled ? "check-circle" : "sparkles")}${p.faceEnrolled ? "Siz tushgan rasmlarni topish yoqilgan" : "Mening suratim kiritilmagan"}</span>
        <h2 style="margin:8px 0 4px;font-size:19px">${p.faceEnrolled ? "Tizim tadbir rasmlaridan siz tushgan rasmlarni avtomatik topadi" : "O‘z suratingizni 1 marta kiriting"}</h2>
        <p style="color:var(--muted);font-size:13.5px;line-height:1.55">
          ${p.faceEnrolled
            ? `Faollashtirilgan: ${formatDateTime(p.faceEnrolledAt)}. Boshqalar tadbirdan guruh rasmini yuklaganda siz tushgan rasmlar darhol pastda ko‘rinadi.`
            : "Yuzingiz aniq ko‘ringan 1 dona surat yuklang yoki kameradan oling. Telefoningizda tadbir rasmi bo‘lmasa ham, boshqalar yuklagan guruh rasmlaridan siz tushgan rasmlar avtomatik topiladi."}
        </p>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;min-width:190px">
        <button type="button" class="button button-primary" data-action="open-face-enroll">${icon("camera")}${p.faceEnrolled ? "Suratimni yangilash" : "Suratimni qo‘shish"}</button>
        ${p.faceEnrolled ? `<button type="button" class="button button-light button-small" data-action="face-rescan">${icon("refresh")}Rasmlarni qayta tekshirish</button>
        <button type="button" class="text-link" style="justify-content:center;color:var(--danger);font-size:12px" data-action="face-delete">O‘chirish</button>` : ""}
      </div>
    </section>` +

    // 2. Auto-Discovered Photos ("Siz tushgan rasmlar")
    `<section class="panel" style="margin-bottom:20px">
      <div class="panel-heading">
        <div>
          <h2>${icon("sparkles")} Siz tushgan rasmlar</h2>
          <p class="panel-description" style="margin:4px 0 0">Tasdiqlasangiz rasm avtomatik ravishda <strong>Yillik Ijtimoiy Faollik Portfelingizga</strong> qo‘shiladi.</p>
        </div>
        <span class="status-badge info">${pendingMatches.length} ta yangi · ${confirmedMatches.length} ta tasdiqlangan</span>
      </div>
      ${state.aiMatches?.length ? `<div class="media-grid">
        ${state.aiMatches.map(m => {
          const isConf = m.status === "confirmed";
          return `<article class="ai-match-card ${isConf ? "confirmed" : ""}">
            <div class="photo-stage">
              <div class="photo-stage-fit">
                <img src="${h(mediaUrl(m.url))}" alt="${h(m.eventTitle)}">
                <div class="face-overlay-box" style="left:${(m.box.x * 100).toFixed(2)}%;top:${(m.box.y * 100).toFixed(2)}%;width:${(m.box.w * 100).toFixed(2)}%;height:${(m.box.h * 100).toFixed(2)}%">
                  <span class="face-overlay-tag">Siz · ${m.confidence}%</span>
                </div>
              </div>
            </div>
            <div class="ai-match-body">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <span class="ai-status-pill ${isConf ? "verified" : ""}">${isConf ? "✓ Portfelga qo‘shilgan" : `🤖 AI Moslik: ${m.confidence}%`}</span>
                <small style="color:var(--subtle)">${dateText(m.eventDate)}</small>
              </div>
              <h3 style="font-size:15px">${h(m.eventTitle)}</h3>
              <p style="font-size:12.5px;color:var(--muted)">Yuklovchi: <strong>${h(m.uploaderName)}</strong>${m.caption ? ` · “${h(m.caption)}”` : ""}</p>
              <div class="ai-match-actions">
                ${isConf
                  ? `<a class="button button-light button-small button-full" href="#portfolio">${icon("trophy")}Portfelda ko‘rish</a>`
                  : `<button type="button" class="button button-primary button-small" style="flex:1" data-action="confirm-face-match" data-id="${h(m.faceId)}">${icon("check")}Ha, bu men — Portfelga qo‘shish</button>
                     <button type="button" class="button button-danger button-small" data-action="reject-face-match" data-id="${h(m.faceId)}">${icon("x")}</button>`}
              </div>
            </div>
          </article>`;
        }).join("")}
      </div>` : emptyState(
        p.faceEnrolled ? "Hozircha yangi topilgan rasm yo‘q" : "Avval o‘z suratingizni kiriting",
        p.faceEnrolled
          ? "Tadbir fotogalereyasiga guruh rasmlari yuklanganda siz tushib qolgan kadrlar shu yerda avtomatik ko‘rinadi."
          : "Suratingizni kiritganingizdan so‘ng tizim barcha tadbir galereyalaridan siz tushib qolgan kadrlarni avtomatik topib beradi.",
        `<button type="button" class="button button-primary" data-action="${p.faceEnrolled ? "open-gallery-upload" : "open-face-enroll"}">${icon(p.faceEnrolled ? "upload" : "camera")}${p.faceEnrolled ? "Tadbir rasmini yuklash" : "Suratimni qo‘shish"}</button>`)}
    </section>` +

    // 3. Shared Event Photo Gallery (Anyone can upload group photos!)
    `<section class="panel">
      <div class="panel-heading">
        <div>
          <h2>Tadbir rasmlari</h2>
          <p class="panel-description" style="margin:4px 0 0">Siz olgan jamoaviy rasmlarni yuklang — tizim undagi do‘stlaringizni aniqlab, “Siz tushgan rasmlar” bo‘limiga yuboradi.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <select id="galleryEventFilter" class="filter-select" aria-label="Tadbir bo‘yicha rasm filtri">
            <option value="all">Barcha tadbirlar</option>
            ${approved.map(e => `<option value="${h(e.id)}" ${galleryFilterEventId === e.id ? "selected" : ""}>${h(e.title)}</option>`).join("")}
          </select>
          <button type="button" class="button button-primary button-small" data-action="open-gallery-upload">${icon("upload")}Rasm yuklash</button>
        </div>
      </div>
      ${galleryItems.length ? `<div class="media-grid">
        ${galleryItems.map(g => `<article class="media-card">
          <div class="photo-stage">
            <div class="photo-stage-fit">
              <img loading="lazy" src="${h(mediaUrl(g.url))}" alt="${h(g.eventTitle)}">
              ${g.faces.map(f => `<div class="face-overlay-box" style="left:${(f.box.x * 100).toFixed(2)}%;top:${(f.box.y * 100).toFixed(2)}%;width:${(f.box.w * 100).toFixed(2)}%;height:${(f.box.h * 100).toFixed(2)}%;border-color:${f.matchedName ? "#22c55e" : "#60a5fa"}">
                ${f.matchedName ? `<span class="face-overlay-tag">${h(f.matchedName)} (${f.confidence}%)</span>` : ""}
              </div>`).join("")}
            </div>
          </div>
          <div class="media-card-body">
            <h3>${h(g.eventTitle)}</h3>
            <p>${h(g.caption || "Tadbir fotogalereyasi")}</p>
            <div class="media-card-foot">
              <small style="color:var(--muted)">${h(g.uploaderName)} · <strong>${g.facesCount} ta yuz</strong></small>
              ${g.uploaderId === p.id || state.role === "admin" ? `<button type="button" class="text-link" style="color:var(--danger);font-size:12px" data-action="delete-gallery-photo" data-id="${h(g.id)}">${icon("trash")}O‘chirish</button>` : ""}
            </div>
          </div>
        </article>`).join("")}
      </div>` : emptyState("Fotogalereya hali bo‘sh", "Tadbirdan guruh rasmini yuklang — AI rasmdagi barcha yuzlarni aniqlab, do‘stlaringizni avtomatik topadi!",
        `<button type="button" class="button button-primary" data-action="open-gallery-upload">${icon("upload")}Birinchi rasmni yuklash</button>`)}
    </section>`;
}

function showFaceEnrollModal() {
  showDialog(modalHead("Mening suratim (Avto-fotoqidiruv)", "Yuzingiz aniq ko‘ringan 1 dona rasm yuklang yoki kameradan suratga tushing.") + `
    <div class="dialog-body">
      <div class="info-banner">${icon("sparkles")}<span>AI neyrotarmoq brauzeringizda yuzingizning 128 o‘lchamli raqamli etalonini yaratadi va barcha tadbir galereyalaridan siz tushib qolgan rasmlarni qidirib topadi.</span></div>
      <div style="margin-bottom:14px">
        <video id="faceEnrollVideo" class="scanner-video" playsinline muted hidden></video>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="button button-ghost" id="startFaceCamBtn" data-action="start-face-camera">${icon("camera")}Kamerani yoqish</button>
          <button type="button" class="button button-primary" id="snapFaceCamBtn" data-action="snap-face-camera" hidden>${icon("check")}Suratga olib AI bilan tasdiqlash</button>
        </div>
      </div>
      <form id="faceEnrollForm" class="dialog-form">
        <div class="field">
          <label for="faceEnrollFile">Yoki qurilmadan aniq portret rasm tanlang</label>
          <input id="faceEnrollFile" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required>
          <small>Faqat 1 ta inson yuzi aniq ko‘ringan rasm tanlang (JPG, PNG, WebP · 8 MB gacha).</small>
        </div>
        <div id="faceEnrollProgress" class="ai-progress"></div>
        <p class="form-error" role="alert"></p>
        <div class="dialog-footer">
          <button type="button" class="button button-light" data-action="close">Bekor qilish</button>
          <button type="submit" class="button button-primary">${icon("sparkles")}AI bilan tahlil qilib saqlash</button>
        </div>
      </form>
    </div>`);
}

function showGalleryUploadModal(preselectEventId = "") {
  if (!state.authenticated) return showAuthModal();
  const approved = state.events.filter(e => e.status === "approved");
  if (!approved.length) return toast("Tasdiqlangan tadbir topilmadi.", "error");
  showDialog(modalHead("Tadbir fotogalereyasiga rasm yuklash", "AI rasmdagi barcha yuzlarni aniqlab, tadbirda tushib qolgan talabalarga avtomatik yuboradi.") + `
    <div class="dialog-body">
      <form id="galleryUploadForm" class="dialog-form">
        <div class="field"><label for="galEvent">Qaysi tadbir rasmi? *</label>
          <select id="galEvent" name="eventId">${approved.map(e => `<option value="${h(e.id)}" ${e.id === preselectEventId ? "selected" : ""}>${h(e.title)} (${dateText(e.date)})</option>`).join("")}</select>
        </div>
        <div class="field"><label for="galFiles">Tadbir rasmi (yoki bir nechta rasm) *</label>
          <input id="galFiles" name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple required>
          <small>Jamoaviy/guruh rasmlarini yuklang — bir vaqtda bir nechta kishi yuzini aniqlaydi!</small>
        </div>
        <div class="field"><label for="galCaption">Izoh (ixtiyoriy)</label>
          <input id="galCaption" name="caption" maxlength="250" placeholder="Masalan: Hackathon finali jamoaviy surati">
        </div>
        <div id="galleryAiProgress" class="ai-progress"></div>
        <p class="form-error" role="alert"></p>
        <div class="dialog-footer">
          <button type="button" class="button button-light" data-action="close">Bekor qilish</button>
          <button type="submit" class="button button-primary">${icon("sparkles")}AI bilan skanerlab yuklash</button>
        </div>
      </form>
    </div>`);
}

/* =========================== ATTENDANCE & NB VERIFICATION DOSSIER =========================== */
async function renderAttendanceCheck() {
  if (!state.authenticated || !["admin", "tutor", "organizer"].includes(state.role)) {
    main.innerHTML = pageHeading("Davomat & NB tekshiruv", "Talaba tadbirga haqiqatan borganmi yoki yo‘qmi — QR, AI foto isboti va shaxsiy shtrix-kodli NB holatini tekshirish.") +
      `<section class="panel" style="max-width:560px;margin:20px auto;text-align:center;padding:34px 24px">
        ${icon("scan")}<h2 style="margin:12px 0 8px">Kirish cheklangan</h2>
        <p class="panel-description">Ushbu bo‘lim faqat tizimda tasdiqlangan <strong>Tyutor</strong>, <strong>Tashkilotchi</strong> yoki <strong>Mas’ul</strong> hisoblari uchun ochiq.</p>
        ${!state.authenticated ? `<button type="button" class="button button-primary" data-action="open-auth">Hisobga kirish</button>` : `<a class="button button-light" href="#events">Tadbirlarga qaytish</a>`}
      </section>`;
    return;
  }

  main.innerHTML = pageHeading("Talaba Davomati & NB Tekshiruv",
    "Tizim orqali istalgan talabaning tadbirga haqiqatan borgan-bormaganini (QR + AI yuz isboti) va shtrix-kodli NB hujjatini tekshiring.",
    `<button type="button" class="button button-primary" data-action="verify-nb">${icon("shield")}Shtrix-kodli NB tekshirish</button>`) +
    `<div class="filters-toolbar" style="margin-bottom:20px">
      <label class="search-field">${icon("search")}
        <input id="attendanceSearchInput" type="search" placeholder="Talaba IDsi (ST-2026-001), F.I.Sh. yoki guruh (KI-21) bo‘yicha izlang..." value="${h(attendanceQuery)}">
      </label>
      <button type="button" class="button button-primary" data-action="search-attendance">Tekshirish</button>
    </div>
    <div id="attendanceResults"><p class="panel-description">Ma’lumotlar yuklanmoqda...</p></div>`;

  await loadAttendanceDossiers();
}

async function loadAttendanceDossiers() {
  const box = $("#attendanceResults");
  if (!box) return;
  try {
    const { students } = await api(`/api/attendance-check?q=${encodeURIComponent(attendanceQuery)}`);
    if (!students.length) {
      box.innerHTML = emptyState("Talaba topilmadi", "Boshqa ID, ism yoki guruh nomi bilan qidiring.");
      return;
    }
    box.innerHTML = students.map(st => `<article class="dossier-card">
      <div class="dossier-head">
        <div style="display:flex;align-items:center;gap:12px">
          <span class="avatar">${h(initials(st.name))}</span>
          <div>
            <h3 style="font-size:16px">${h(st.name)} <span class="status-badge info" style="margin-left:6px">${h(st.id)}</span></h3>
            <p style="color:var(--muted);font-size:13px">${h(st.group)} · ${h(st.university)}</p>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span class="status-badge">${icon("check-circle")}Borgan: ${st.attendedTotal} / ${st.registeredTotal}</span>
          <span class="status-badge ${st.hasFaceId ? "gold" : "pending"}">${st.hasFaceId ? "🤖 AI Face ID faol" : "Face ID yo‘q"}</span>
          <span class="status-badge info">${st.photosCount} foto isbot</span>
        </div>
      </div>
      ${st.records.length ? `<div class="table-wrap"><table class="data-table">
        <thead><tr><th>Tadbir</th><th>Sana</th><th>Tadbirga borganmi?</th><th>AI Foto Isboti</th><th>Shaxsiy NB Shtrix-kod</th></tr></thead>
        <tbody>${st.records.map(r => `<tr>
          <td><strong>${h(r.eventTitle)}</strong><span class="table-sub">Chipta: ${h(r.ticketCode)}</span></td>
          <td>${dateText(r.date)}<span class="table-sub">${h(r.time)}</span></td>
          <td>${r.attended
            ? `<span class="status-badge">${icon("check-circle")}HA — Borgan</span><span class="table-sub">${formatDateTime(r.checkedAt)}</span>`
            : `<span class="status-badge rejected">${icon("x")}YO‘Q — Tasdiqlanmagan</span>`}</td>
          <td>${r.aiVerified
            ? `<span class="ai-status-pill verified">🤖 AI Tasdiqlagan (${r.aiConfidence}%)</span>`
            : `<span style="color:var(--subtle);font-size:12px">Yuklanmagan</span>`}</td>
          <td>${r.needsDocument
            ? (r.attended && r.orderNumber
              ? `<code>${h(r.verifyCode)}</code><span class="table-sub">Buyruq № ${h(r.orderNumber)} · ${r.nbUsedAt ? "✓ Qabul qilingan" : "Ochiq"}</span>`
              : `<span class="status-badge pending">Hali berilmagan</span>`)
            : `<span style="color:var(--subtle)">So‘ralmagan</span>`}</td>
        </tr>`).join("")}</tbody></table></div>` : `<p class="panel-description" style="margin:0">Bu talaba hali biror tadbirga yozilmagan.</p>`}
    </article>`).join("");
  } catch (err) {
    box.innerHTML = `<p class="form-error">${h(err.message)}</p>`;
  }
}

/* =========================== EVENTS DISCOVERY =========================== */
function bookmarkButton(ev) {
  const saved = state.savedEventIds.includes(ev.id);
  return `<button type="button" class="icon-button event-save" data-action="bookmark" data-id="${h(ev.id)}"
    aria-label="${h(ev.title + (saved ? " — saqlanganlardan olish" : " — saqlash"))}" aria-pressed="${saved}">${icon("bookmark")}</button>`;
}

function eventCard(ev) {
  const cat = categoryOf(ev.category);
  const dt = dateParts(ev.date);
  const reg = registrationFor(ev.id);
  const wl = waitlistFor(ev.id);
  const past = eventEnded(ev);
  const full = ev.participants >= ev.capacity;

  let action = "join", actionLabel = "Qatnashish", btnClass = "button-primary", btnIcon = "arrow-right";
  if (reg) { action = "ticket"; actionLabel = "QR Chipta"; btnClass = "button-ghost"; btnIcon = "qr"; }
  else if (wl) { action = "detail"; actionLabel = `Kutish (#${wl.position})`; btnClass = "button-warning"; btnIcon = "clock"; }
  else if (past) { action = "detail"; actionLabel = "Tafsilotlar"; btnClass = "button-light"; btnIcon = "arrow-right"; }
  else if (full) { action = "join"; actionLabel = "Kutish ro‘yxati"; btnClass = "button-warning"; btnIcon = "clock"; }

  let placesText = `${ev.capacity - ev.participants} ta joy qoldi`;
  let availClass = "";
  if (past) { placesText = "Yakunlangan"; availClass = "unavailable"; }
  else if (full) { placesText = `Band${ev.waitlistCount ? ` · ${ev.waitlistCount} navbatda` : ""}`; availClass = "warning"; }

  return `<article class="event-card">
    <div class="event-card-inner">
      <div class="event-visual">
        ${visualMarkup(ev)}
        <time class="event-date" datetime="${h(ev.date)}"><strong>${dt.day}</strong><span>${dt.month}</span></time>
        ${bookmarkButton(ev)}
        <div class="event-visual-badges">
          ${ev.teamEnabled ? `<span class="event-team-pill">Jamoaviy (≤${ev.teamMaxSize})</span>` : (ev.photosCount ? `<span class="event-team-pill">📷 ${ev.photosCount} rasm</span>` : "<span></span>")}
          <span class="event-scope">${ev.scope === "inter" ? "Universitetlararo" : "Universitet ichida"}</span>
        </div>
      </div>
      <div class="event-body">
        <div class="event-meta-row">
          <span class="category-label ${cat.id}">${icon(cat.icon)}${h(cat.label)}</span>
          <span class="event-time">${icon("clock")}${h(ev.time)} – ${h(ev.endTime)}</span>
        </div>
        <h3 class="event-title"><button type="button" data-action="detail" data-id="${h(ev.id)}">${h(ev.title)}</button></h3>
        <div class="event-location">${icon("pin")}<span>${h(ev.location)}</span></div>
        <p class="event-university">${h(ev.university)}</p>
        ${ev.ratingCount ? `<span class="event-rating-inline">★ ${ev.ratingAvg} (${ev.ratingCount} baho)</span>` : ""}
      </div>
      <div class="event-footer">
        <span class="event-availability ${availClass}"><span class="availability-dot"></span>${h(placesText)}</span>
        <button type="button" class="button ${btnClass}" data-action="${action}" data-id="${h(ev.id)}">${actionLabel} ${icon(btnIcon)}</button>
      </div>
    </div>
  </article>`;
}

function renderEvents() {
  const approved = state.events.filter(e => e.status === "approved");
  const upcoming = approved.filter(e => !eventEnded(e));
  const featured = upcoming.find(e => e.id === "e1") || upcoming[0] || approved[0];
  const pendingAi = (state.aiMatches || []).filter(m => m.status === "ai_matched").length;
  const myRank = state.profile ? state.leaderboard.find(l => l.id === state.profile.id) : null;

  const featureCard = featured ? `<button type="button" class="featured-event" data-action="detail" data-id="${h(featured.id)}">
    <span class="featured-icon">${icon(categoryOf(featured.category).icon)}</span>
    <span><small>TAVSIYA ETILGAN TADBIR</small><strong>${h(featured.title)}</strong><span>${dateText(featured.date)} · ${h(featured.time)}</span></span>
    ${icon("arrow-up-right")}
  </button>` : "";

  const stats = [
    ["calendar", upcoming.length, "Yaqinlashayotgan tadbir", "blue"],
    ["camera", pendingAi ? `${pendingAi} yangi!` : `${state.gallery.length} rasm`, pendingAi ? "AI sizni topgan rasmlar" : "AI fotogalereya", "violet"],
    ["ticket", state.registrations.length, "Mening ishtirokim", "orange"],
    ["award", myRank ? `${myRank.points} ball` : "0 ball", myRank ? myRank.level : "Ijtimoiy faollik", "gold"]
  ];

  main.innerHTML = `
    ${pageHeading("Tadbirlar", "Tadbirga qatnashing, “Rasmlar” bo‘limidan siz tushgan rasmlarni topib portfelga to‘plang va shaxsiy shtrix-kodli NB PDF oling.",
      `<a class="button button-light" href="#gallery">${icon("camera")}Rasmlar</a>
       <a class="button button-primary" href="#create">${icon("plus")}Tyutor / Tadbir arizasi</a>`)}

    <section class="hero" aria-label="Universitet tadbirlari">
      <div class="hero-art">${visualMarkup(null, true)}</div>
      <div class="hero-copy">
        <div class="hero-label">${icon("sparkles")} UNIVERSITET TADBIRLARI PLATFORMASI</div>
        <h2>Kampus hayoti<br><em>bir platformada.</em></h2>
        <p>Tadbirlarga yoziling, boshqalar yuklagan guruh rasmlaridan siz tushgan rasmlarni avtomatik toping va shaxsiy shtrix-kodli NB hujjatingizni oling.</p>
        <div class="hero-actions">
          <button type="button" class="button button-hero" data-action="browse-events">Tadbirlarni ko‘rish ${icon("arrow-down")}</button>
          <a class="button button-hero-outline" href="#gallery">${icon("camera")}Rasmlar</a>
        </div>
      </div>
      ${featureCard}
    </section>

    <section class="stats-bar" aria-label="Platforma ko‘rsatkichlari">
      ${stats.map(([ic, val, label, tone]) => `<div class="stat">
        <span class="stat-icon ${tone}">${icon(ic)}</span>
        <div><strong>${h(val)}</strong><small>${h(label)}</small></div>
      </div>`).join("")}
    </section>

    <section class="discovery-section" aria-labelledby="eventsHeading">
      <div class="section-heading">
        <div><p class="eyebrow">KASHF ETING</p><h2 id="eventsHeading" tabindex="-1">Barcha tadbirlar <span id="eventsCount"></span></h2></div>
        <div class="heading-actions">
          <a class="button button-light button-small" href="#calendar">${icon("calendar")}Taqvim</a>
          <a class="button button-light button-small" href="#analytics">${icon("chart")}Analitika</a>
        </div>
      </div>

      <div class="filters-toolbar">
        <label class="search-field">${icon("search")}
          <input id="eventSearch" type="search" placeholder="Tadbir, mavzu, klub yoki joy nomini izlang..." value="${h(filters.search)}">
        </label>
        <select id="universityFilter" class="filter-select" aria-label="Universitet"><option value="all">Barcha universitetlar</option>${universityOptions(filters.university)}</select>
        <select id="scopeFilter" class="filter-select" aria-label="Ko‘lam"><option value="all">Barcha ko‘lamlar</option><option value="internal">Universitet ichida</option><option value="inter">Universitetlararo</option></select>
        <select id="statusFilter" class="filter-select" aria-label="Holat"><option value="all">Barcha holatlar</option><option value="upcoming">Yaqinlashayotgan</option><option value="open">Bo‘sh joyi bor</option><option value="past">Yakunlangan</option></select>
        <select id="sortFilter" class="filter-select" aria-label="Saralash"><option value="date">Eng yaqin sana</option><option value="popular">Eng ommabop</option><option value="rating">Eng yuqori reyting</option></select>
        <div class="view-switch" role="group">
          ${[["grid", "Kartalar"], ["list", "Ro‘yxat"]].map(([v, l]) =>
            `<button type="button" data-action="view" data-view="${v}" aria-label="${l}" aria-pressed="${filters.view === v}" class="${filters.view === v ? "selected" : ""}">${icon(v)}</button>`
          ).join("")}
        </div>
      </div>

      <div class="filter-row">
        <div class="category-tabs" role="group">
          ${CATEGORIES.map(c => `<button type="button" class="category-tab ${filters.category === c.id ? "selected" : ""}" data-action="category" data-category="${c.id}" aria-pressed="${filters.category === c.id}">${icon(c.icon)}${h(c.label)}</button>`).join("")}
        </div>
      </div>

      <div class="event-grid ${filters.view === "list" ? "list-view" : ""}" id="eventResults" aria-live="polite"></div>
      <div class="load-more-row" id="loadMore"></div>
    </section>`;

  $("#universityFilter").value = filters.university;
  $("#scopeFilter").value = filters.scope;
  $("#statusFilter").value = filters.status;
  $("#sortFilter").value = filters.sort;
  renderEventResults();
}

function renderEventResults() {
  const q = normalize(filters.search);
  let list = state.events.filter(e => e.status === "approved").filter(e => {
    const hay = normalize(`${e.title} ${e.description} ${e.location} ${e.university} ${e.organizer} ${e.targetGroups}`);
    if (q && !hay.includes(q)) return false;
    if (filters.university !== "all" && e.university !== filters.university) return false;
    if (filters.scope !== "all" && e.scope !== filters.scope) return false;
    if (filters.category !== "all" && e.category !== filters.category) return false;
    const ended = eventEnded(e);
    if (filters.status === "upcoming" && ended) return false;
    if (filters.status === "past" && !ended) return false;
    if (filters.status === "open" && (ended || e.participants >= e.capacity)) return false;
    return true;
  });

  if (filters.sort === "popular") list.sort((a, b) => b.participants - a.participants);
  else if (filters.sort === "rating") list.sort((a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount);
  else list.sort((a, b) => Number(eventEnded(a)) - Number(eventEnded(b)) || (a.date + a.time).localeCompare(b.date + b.time));

  $("#eventsCount").textContent = `${list.length} ta`;
  const grid = $("#eventResults");
  grid.classList.toggle("list-view", filters.view === "list");
  grid.innerHTML = list.length
    ? list.slice(0, filters.limit).map(eventCard).join("")
    : emptyState("Mos tadbir topilmadi", "Boshqa kalit so‘z bilan qidiring yoki filtrlarni tozalang.",
        `<button type="button" class="button button-light" data-action="clear-filters">${icon("refresh")}Filtrlarni tozalash</button>`);
  $("#loadMore").innerHTML = list.length > filters.limit
    ? `<button type="button" class="button button-light" data-action="load-more">Yana ${Math.min(6, list.length - filters.limit)} ta tadbir ${icon("chevron-down")}</button>` : "";
}

/* =========================== EVENT DETAIL MODAL =========================== */
function showEventDetail(id) {
  const ev = eventById(id);
  if (!ev) return;
  const cat = categoryOf(ev.category);
  const reg = registrationFor(id);
  const wl = waitlistFor(id);
  const past = eventEnded(ev);
  const full = ev.participants >= ev.capacity;
  const isManager = state.authenticated && (state.role === "admin" || ev.ownerId === state.profile.id);
  const shareUrl = `${location.origin}/#events?event=${encodeURIComponent(ev.id)}`;
  const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`🎓 ${ev.title}\n📅 ${dateText(ev.date, true)} · ${ev.time}\n📍 ${ev.location}`)}`;
  const gcalDates = `${ev.date.replace(/-/g, "")}T${ev.time.replace(":", "")}00/${ev.date.replace(/-/g, "")}T${ev.endTime.replace(":", "")}00`;
  const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ev.title)}&dates=${gcalDates}&ctz=Asia/Tashkent&location=${encodeURIComponent(ev.location + ", " + ev.university)}&details=${encodeURIComponent(ev.description.slice(0, 500))}`;

  let primaryBtn = "";
  if (reg) primaryBtn = `<button type="button" class="button button-primary" data-action="ticket" data-id="${h(id)}">${icon("qr")}QR Chiptam</button>`;
  else if (wl) primaryBtn = `<button type="button" class="button button-danger" data-action="leave-waitlist" data-id="${h(id)}">Kutish ro‘yxatidan chiqish (#${wl.position})</button>`;
  else if (ev.status === "pending" && state.role === "admin") primaryBtn = `<button type="button" class="button button-danger" data-action="decision" data-decision="rejected" data-id="${h(id)}">Rad etish</button><button type="button" class="button button-primary" data-action="decision" data-decision="approved" data-id="${h(id)}">${icon("check")}Tasdiqlash</button>`;
  else if (canJoin(ev)) primaryBtn = `<button type="button" class="button ${full ? "button-warning" : "button-primary"}" data-action="join" data-id="${h(id)}">${full ? "Kutish ro‘yxatiga kirish" : "Ro‘yxatdan o‘tish"} ${icon(full ? "clock" : "arrow-right")}</button>`;
  else primaryBtn = `<span class="status-badge pending">${ev.status !== "approved" ? "Ro‘yxat ochilmagan" : past ? "Yakunlangan" : "Mezbon universitet uchun"}</span>`;

  const myReview = ev.reviews?.find(r => r.userId === state.profile?.id);
  const canReview = Boolean(reg?.attended);

  showDialog(`
    <div class="dialog-visual">${visualMarkup(ev)}<button type="button" class="icon-button" data-action="close" aria-label="Oynani yopish">${icon("x")}</button></div>
    <div class="dialog-head">
      <div>
        <div class="detail-title-row">
          <span class="category-label ${cat.id}">${icon(cat.icon)}${h(cat.label)}</span>
          <span class="status-badge info">${ev.scope === "inter" ? "Universitetlararo" : "Universitet ichida"}</span>
          ${ev.teamEnabled ? `<span class="status-badge gold">Jamoaviy (≤${ev.teamMaxSize})</span>` : ""}
          ${statusMarkup(ev.status)}
        </div>
        <h1 id="dialogTitle">${h(ev.title)}</h1>
      </div>
    </div>
    <div class="dialog-body">
      <div class="detail-grid">
        <div class="detail-item">${icon("calendar")}<div><small>Sana va vaqt</small>${dateText(ev.date, true)}<br>${h(ev.time)} – ${h(ev.endTime)}</div></div>
        <div class="detail-item">${icon("pin")}<div><small>Manzil</small>${h(ev.location)}</div></div>
        <div class="detail-item">${icon("university")}<div><small>Mezbon universitet</small>${h(ev.university)}${ev.targetGroups ? `<br><small style="text-transform:none">Guruhlar: ${h(ev.targetGroups)}</small>` : ""}</div></div>
        <div class="detail-item">${icon("users")}<div><small>Ishtirokchilar</small>${ev.participants} / ${ev.capacity} ta joy${ev.waitlistCount ? `<br>${ev.waitlistCount} kishi navbatda` : ""}</div></div>
      </div>
      <p class="detail-description">${h(ev.description)}</p>
      <div class="detail-organizer">
        <span class="avatar">${h(initials(ev.organizer))}</span>
        <span>${h(ev.organizer)}<small>${h(ev.organizerType)} · Tadbir tashkilotchisi</small></span>
        ${isManager ? `<button type="button" class="button button-light button-small" style="margin-left:auto" data-action="edit-event" data-id="${h(id)}">${icon("edit")}Tahrirlash</button>` : ""}
      </div>

      ${ev.status === "approved" ? `<div class="share-bar">
        <button type="button" class="button button-ghost button-small" data-action="open-gallery-upload" data-id="${h(id)}">${icon("camera")}AI Galereyaga rasm yuklash (${ev.photosCount || 0})</button>
        <a class="button button-light button-small" href="${tgUrl}" target="_blank" rel="noopener">${icon("share")}Telegram</a>
        <button type="button" class="button button-light button-small" data-action="copy-link" data-url="${h(shareUrl)}">Havola</button>
        <button type="button" class="button button-light button-small" data-action="download-ics" data-id="${h(id)}">${icon("calendar")}.ics</button>
        <a class="button button-light button-small" href="${gcalUrl}" target="_blank" rel="noopener">Google Cal</a>
      </div>` : ""}

      ${ev.orderNeeded ? `<div class="info-banner">${icon("file")}<span><strong>Shaxsiy shtrix-kodli NB hujjati</strong><br>Tadbirga borganingiz QR yoki AI orqali tasdiqlanib, buyruq PDF yuklangach, faqat sizning IDingizga bog‘langan NB PDFni olasiz.</span></div>` : ""}
      ${ev.reviewNote ? `<div class="info-banner ${ev.status === "rejected" ? "warning" : "success"}">${icon("info")}<span><strong>Mas’ul izohi (${h(ev.reviewedBy || "Mas’ul")})</strong><br>${h(ev.reviewNote)}</span></div>` : ""}

      <div class="capacity-track"><div class="capacity-fill" style="width:${Math.min(100, (ev.participants / Math.max(1, ev.capacity)) * 100)}%"></div></div>
      <div class="capacity-caption"><span>${ev.participants} kishi ro‘yxatdan o‘tgan</span><span>${Math.max(0, ev.capacity - ev.participants)} ta joy qoldi</span></div>

      ${ev.announcements?.length ? `<div class="sub-section"><h3>${icon("megaphone")}E’lonlar (${ev.announcements.length})</h3>
        <div class="comment-list">${ev.announcements.map(a => `<div class="comment-item"><div class="comment-meta"><strong>${h(a.title)}</strong><span>${h(a.authorName)} · ${formatDateTime(a.createdAt)}</span></div><div>${h(a.body)}</div></div>`).join("")}</div>
      </div>` : ""}

      ${ev.status === "approved" ? `<div class="sub-section">
        <h3>${icon("star")}Reyting va sharhlar ${ev.ratingCount ? `(${ev.ratingAvg} ★ · ${ev.ratingCount})` : ""}</h3>
        ${ev.reviews?.length ? `<div class="comment-list">${ev.reviews.map(r => `<div class="comment-item"><div class="comment-meta"><strong>${h(r.userName)} · ${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</strong><span>${formatDateTime(r.createdAt)}</span></div>${r.comment ? `<div>${h(r.comment)}</div>` : ""}</div>`).join("")}</div>` : `<p class="panel-description" style="margin-bottom:10px">Hali sharh qoldirilmagan.</p>`}
        ${canReview ? `<form id="reviewForm" data-id="${h(id)}" class="dialog-form" style="margin-top:10px">
          <div style="display:flex;align-items:center;gap:10px">
            <label style="font-size:13px;font-weight:700">Bahoyingiz:</label>
            <input type="hidden" name="rating" id="ratingValue" value="${myReview?.rating || 5}">
            <div class="star-picker" id="starPicker">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star-btn ${n <= (myReview?.rating || 5) ? "active" : ""}" data-action="pick-star" data-star="${n}">★</button>`).join("")}</div>
          </div>
          <div class="field"><textarea name="comment" maxlength="600" placeholder="Taassurotingizni yozing (+5 ball)...">${h(myReview?.comment || "")}</textarea></div>
          <button type="submit" class="button button-light button-small" style="justify-self:start">${myReview ? "Yangilash" : "Baho qoldirish"}</button>
        </form>` : ""}
      </div>
      <div class="sub-section">
        <h3>${icon("message")}Savol-javob (${ev.comments?.length || 0})</h3>
        <div class="comment-list">${ev.comments?.length ? ev.comments.map(c => `<div class="comment-item"><div class="comment-meta"><strong>${h(c.userName)} <span class="status-badge info" style="padding:2px 6px;font-size:10px">${h(ROLE_NAMES[c.userRole] || c.userRole)}</span></strong><span>${formatDateTime(c.createdAt)}</span></div><div>${h(c.body)}</div></div>`).join("") : `<p class="panel-description" style="margin-bottom:8px">Savolingiz bormi? Yozing.</p>`}</div>
        ${state.authenticated ? `<form id="commentForm" data-id="${h(id)}" style="display:flex;gap:8px">
          <input name="body" required minlength="2" maxlength="600" placeholder="Savol yoki fikr yozing..." style="flex:1;min-height:40px;padding:8px 12px;border:1px solid var(--line);border-radius:9px;background:var(--paper);color:var(--ink)">
          <button type="submit" class="button button-primary button-small">Yuborish</button>
        </form>` : `<button type="button" class="text-link" data-action="open-auth">Savol yozish uchun kiring →</button>`}
      </div>` : ""}

      <div class="dialog-footer"><button type="button" class="button button-light" data-action="close">Yopish</button>${primaryBtn}</div>
    </div>`);
}

/* =========================== JOIN, QR TICKET, REGISTRATIONS =========================== */
function showJoinModal(id) {
  if (!state.authenticated) return showAuthModal();
  const ev = eventById(id);
  if (!ev || !canJoin(ev)) return toast("Bu tadbirga ro‘yxatdan o‘tib bo‘lmaydi.", "error");
  const full = ev.participants >= ev.capacity;
  showDialog(modalHead(full ? "Kutish ro‘yxatiga qo‘shilish" : "Tadbirga ro‘yxatdan o‘tish", `${ev.title} · ${dateText(ev.date)}`) + `
    <div class="dialog-body">
      <form id="joinForm" data-id="${h(id)}" class="dialog-form">
        <div class="info-banner ${full ? "warning" : ""}">${icon(full ? "clock" : "user")}
          <span><strong>${h(state.profile.name)}</strong> (${h(state.profile.id)} · ${h(state.profile.group || ROLE_NAMES[state.profile.role])})<br>
          ${full ? "Joylar to‘lgan. Kutish ro‘yxatiga kirib turing — joy bo‘shasa avtomatik qo‘shilasiz!" : h(state.profile.university)}</span>
        </div>
        ${ev.teamEnabled ? `<div class="form-grid">
          <div class="field"><label for="teamName">Jamoa nomi (ixtiyoriy)</label><input id="teamName" name="teamName" maxlength="60" placeholder="Masalan, NeuralUz"></div>
          <div class="field"><label for="teamMembers">Jamoa a’zolari (≤${ev.teamMaxSize})</label><input id="teamMembers" name="teamMembers" maxlength="240" placeholder="Ism, familiyalar"></div>
        </div>` : ""}
        <label class="check-field"><input type="checkbox" name="needsDocument" ${ev.orderNeeded ? "checked" : ""}>
          <span><strong>Tadbir darsimga to‘g‘ri keladi (NB hujjati kerak)</strong><small>Tadbirga borganingiz tasdiqlangach shaxsiy shtrix-kodli NB PDF ochiladi.</small></span>
        </label>
        <p class="form-error" role="alert"></p>
        <div class="dialog-footer">
          <button type="button" class="button button-light" data-action="detail" data-id="${h(id)}">Orqaga</button>
          <button type="submit" class="button ${full ? "button-warning" : "button-primary"}" autofocus>${full ? "Kutish ro‘yxatiga kirish" : "Ishtirokni tasdiqlash"} ${icon("check")}</button>
        </div>
      </form>
    </div>`);
}

function showTicket(id) {
  const ev = eventById(id), reg = registrationFor(id);
  if (!ev || !reg) return;
  const qrSvg = window.RenesansQR ? window.RenesansQR.toSvg(reg.code, `Chipta QR ${reg.code}`) : "";
  showDialog(modalHead("Mening QR chiptam", "Tadbirga kirishda tashkilotchiga QR kodni ko‘rsating.") + `
    <div class="dialog-body">
      <div class="ticket">
        <h3>${h(ev.title)}</h3>
        <p>${dateText(ev.date, true)} · ${h(ev.time)} – ${h(ev.endTime)}<br>${h(ev.location)}</p>
        <div class="qr-box">${qrSvg}</div>
        <span class="ticket-code">${h(reg.code)}</span>
        <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">
          <span class="status-badge ${reg.attended ? "" : "info"}">${icon(reg.attended ? "check-circle" : "ticket")}${reg.attended ? "Qatnashuv tasdiqlangan" : "Ro‘yxatga olindi"}</span>
          ${reg.aiVerified ? `<span class="ai-status-pill verified">🤖 AI Yuz Tasdiqlagan (${reg.aiConfidence}%)</span>` : ""}
        </div>
        <div class="ticket-info">
          <p><strong>${h(reg.name)}</strong> · ${h(reg.studentId)}<br>${h(reg.group || reg.participantType)} · ${h(reg.university)}</p>
          ${reg.teamName ? `<p style="margin-top:6px"><strong>Jamoa:</strong> ${h(reg.teamName)}${reg.teamMembers ? ` (${h(reg.teamMembers)})` : ""}</p>` : ""}
        </div>
      </div>
      <div class="dialog-footer split">
        ${reg.attended ? "<span></span>" : `<button type="button" class="text-link" style="color:var(--danger)" data-action="cancel-registration" data-id="${h(id)}">Ishtirokni bekor qilish</button>`}
        <div style="display:flex;gap:8px">
          <button type="button" class="button button-light" data-action="print-ticket">${icon("printer")}Chop etish</button>
          <button type="button" class="button button-primary" data-action="close">Yopish</button>
        </div>
      </div>
    </div>`);
}

function showCancelConfirm(id) {
  const ev = eventById(id);
  if (!ev) return;
  showDialog(modalHead("Ishtirokni bekor qilish", ev.title) + `<div class="dialog-body">
    <p class="detail-description">Ro‘yxatdan chiqsangiz joyingiz bo‘shaydi va kutish ro‘yxatidagi birinchi talaba avtomatik qabul qilinadi.</p>
    <div class="dialog-footer">
      <button type="button" class="button button-light" data-action="ticket" data-id="${h(id)}" autofocus>Orqaga</button>
      <button type="button" class="button button-danger" data-action="confirm-cancel" data-id="${h(id)}">Ha, bekor qilish</button>
    </div></div>`);
}

function renderRegistrations() {
  if (!state.authenticated) return renderAuthPrompt("Mening ishtirokim", "Ro‘yxatdan o‘tgan tadbirlar, QR chiptalar va arizalaringiz.");
  const registered = state.registrations.map(r => ({ r, e: eventById(r.eventId) })).filter(x => x.e).sort((a, b) => a.e.date.localeCompare(b.e.date));
  const wlItems = state.waitlist.map(w => ({ w, e: eventById(w.eventId) })).filter(x => x.e);
  const mine = state.events.filter(e => e.ownerId === state.profile.id);

  main.innerHTML = pageHeading("Mening ishtirokim", "QR chiptalar, kutish ro‘yxati va yuborgan tadbir arizalaringiz.",
    `<a class="button button-primary" href="#events">${icon("plus")}Tadbir topish</a>`) +
    `<div class="summary-chips">
      <span class="summary-chip"><strong>${registered.length}</strong>ro‘yxatdan o‘tilgan</span>
      <span class="summary-chip"><strong>${registered.filter(x => x.r.attended).length}</strong>tasdiqlangan qatnashuv</span>
      <span class="summary-chip"><strong>${wlItems.length}</strong>kutish ro‘yxatida</span>
      <span class="summary-chip"><strong>${mine.length}</strong>mening arizam</span>
    </div>` +
    (registered.length ? `<section class="panel"><div class="panel-heading"><h2>Ishtirok etadigan tadbirlarim</h2></div><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Tadbir</th><th>Sana</th><th>Isbot / NB Holati</th><th>Amal</th></tr></thead>
      <tbody>${registered.map(({ r, e }) => `<tr>
        <td><button type="button" class="text-link table-title" data-action="detail" data-id="${h(e.id)}">${h(e.title)}</button>
          <span class="table-sub">${h(e.location)}${r.teamName ? ` · Jamoa: ${h(r.teamName)}` : ""}</span></td>
        <td>${dateText(e.date)}<span class="table-sub">${h(e.time)} – ${h(e.endTime)}</span></td>
        <td>${r.attended ? `<span class="status-badge">${icon("check-circle")}Qatnashdi</span> ` : ""}
          ${r.aiVerified ? `<span class="ai-status-pill verified" style="font-size:11px;padding:3px 7px">🤖 AI</span> ` : ""}
          ${r.needsDocument ? `<a href="#documents" class="status-badge ${state.orders[e.id] && r.attended ? "" : "pending"}">${icon("file")}${state.orders[e.id] && r.attended ? "NB PDF tayyor" : "NB kutilmoqda"}</a>`
            : `<button type="button" class="text-link" data-action="request-doc" data-id="${h(e.id)}">NB so‘rash</button>`}</td>
        <td><div class="row-actions"><button type="button" class="button button-light button-small" data-action="ticket" data-id="${h(e.id)}">${icon("qr")}QR Chipta</button></div></td>
      </tr>`).join("")}</tbody></table></div></section>`
      : emptyState("Hali tadbir tanlamadingiz", "Qiziqishingizga mos tadbirni topib joy band qiling.", `<a class="button button-primary" href="#events">Tadbirlarni ko‘rish ${icon("arrow-right")}</a>`)) +
    (wlItems.length ? `<section class="panel"><div class="panel-heading"><h2>Kutish ro‘yxatidagi tadbirlarim</h2></div><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Tadbir</th><th>Sana</th><th>Navbat</th><th>Amal</th></tr></thead>
      <tbody>${wlItems.map(({ w, e }) => `<tr>
        <td><button type="button" class="text-link table-title" data-action="detail" data-id="${h(e.id)}">${h(e.title)}</button></td>
        <td>${dateText(e.date)} · ${h(e.time)}</td>
        <td><span class="status-badge pending">${icon("clock")}${w.position}-navbat</span></td>
        <td><div class="row-actions"><button type="button" class="button button-danger button-small" data-action="leave-waitlist" data-id="${h(e.id)}">Chiqish</button></div></td>
      </tr>`).join("")}</tbody></table></div></section>` : "") +
    (mine.length ? `<section class="panel"><div class="panel-heading"><h2>Men yuborgan tadbir arizalari</h2><a class="text-link" href="#manage">Boshqaruv paneli ${icon("arrow-right")}</a></div><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Tadbir</th><th>Sana</th><th>Holat</th><th>Mas’ul izohi</th><th>Amallar</th></tr></thead>
      <tbody>${mine.map(e => `<tr>
        <td><button type="button" class="text-link table-title" data-action="detail" data-id="${h(e.id)}">${h(e.title)}</button></td>
        <td>${dateText(e.date)}</td>
        <td>${statusMarkup(e.status)}</td>
        <td>${h(e.reviewNote || "—")}</td>
        <td><div class="row-actions">
          <button type="button" class="button button-light button-small" data-action="edit-event" data-id="${h(e.id)}">${icon("edit")}${e.status === "rejected" ? "Qayta yuborish" : "Tahrirlash"}</button>
          ${e.status === "approved" ? `<button type="button" class="button button-primary button-small" data-action="checkin-modal" data-id="${h(e.id)}">${icon("qr")}Check-in</button>` : ""}
        </div></td>
      </tr>`).join("")}</tbody></table></div></section>` : "");
}

/* =========================== CALENDAR, SAVED, NB DOCUMENTS =========================== */
function renderCalendar() {
  const today = tashkentTodayStr();
  if (!calendarYearMonth) { const { y, m } = parseYmd(today); calendarYearMonth = { y, m }; }
  const { y: year, m: month1 } = calendarYearMonth;
  const monthIdx = month1 - 1;
  const firstDow = (new Date(Date.UTC(year, monthIdx, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const totalCells = Math.ceil((firstDow + daysInMonth) / 7) * 7;
  const approved = state.events.filter(e => e.status === "approved");

  let cells = "";
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(Date.UTC(year, monthIdx, i - firstDow + 1));
    const key = d.toISOString().slice(0, 10);
    const outside = d.getUTCMonth() !== monthIdx;
    const dayEvents = approved.filter(e => e.date === key);
    const tag = dayEvents.length ? "button" : "div";
    cells += `<${tag} ${dayEvents.length ? `type="button" data-action="calendar-day" data-date="${key}"` : ""} class="calendar-day ${outside ? "outside" : ""} ${dayEvents.length ? "has-events" : ""} ${key === today ? "is-today" : ""}">
      <span class="day-number">${d.getUTCDate()}</span>
      ${dayEvents.slice(0, 2).map(e => `<span class="calendar-event">${h(e.time)} · ${h(e.title)}</span>`).join("")}
      ${dayEvents.length > 2 ? `<span class="calendar-more">+${dayEvents.length - 2} ta</span>` : ""}
    </${tag}>`;
  }
  const monthlyCount = approved.filter(e => e.date.startsWith(`${year}-${String(month1).padStart(2, "0")}`)).length;
  main.innerHTML = pageHeading("Taqvim", "Toshkent vaqti (UTC+5) bo‘yicha tasdiqlangan tadbirlar taqvimi.") +
    `<section class="panel"><div class="panel-heading">
      <div class="calendar-toolbar">
        <button type="button" class="icon-button" data-action="calendar-prev">${icon("chevron-left")}</button>
        <h2>${MONTHS[monthIdx]} ${year}</h2>
        <button type="button" class="icon-button" data-action="calendar-next">${icon("chevron-right")}</button>
      </div>
      <button type="button" class="button button-light button-small" data-action="calendar-today">${icon("calendar")}Joriy oy</button>
    </div>
    <div class="calendar-grid">${["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"].map(w => `<div class="calendar-weekday">${w}</div>`).join("")}${cells}</div>
    <p class="panel-description" style="margin:14px 0 0">Bu oyda <strong>${monthlyCount} ta</strong> tadbir mavjud.</p></section>`;
}

function showCalendarDay(dateStr) {
  const list = state.events.filter(e => e.status === "approved" && e.date === dateStr);
  showDialog(modalHead(dateText(dateStr, true), `${list.length} ta tadbir`) + `<div class="dialog-body"><div class="day-events-list">
    ${list.map(e => `<div class="day-event-item"><div><h3>${h(e.title)}</h3><p>${h(e.time)} – ${h(e.endTime)} · ${h(e.location)}</p></div>
      <div style="display:flex;gap:6px"><button type="button" class="button button-light button-small" data-action="download-ics" data-id="${h(e.id)}">${icon("calendar")}</button>
      <button type="button" class="button button-primary button-small" data-action="detail" data-id="${h(e.id)}">Ko‘rish</button></div></div>`).join("")}
  </div></div>`);
}

function renderSaved() {
  if (!state.authenticated) return renderAuthPrompt("Saqlanganlar", "Saqlangan tadbirlaringiz barcha qurilmalarda saqlanadi.");
  const list = state.events.filter(e => e.status === "approved" && state.savedEventIds.includes(e.id));
  main.innerHTML = pageHeading("Saqlangan tadbirlar", "Keyinroq qatnashish uchun belgilangan tadbirlar.", `<a class="button button-light" href="#events">${icon("grid")}Tadbirlar</a>`) +
    (list.length ? `<div class="event-grid">${list.map(eventCard).join("")}</div>` : emptyState("Saqlangan tadbirlar yo‘q", "Tadbir kartasidagi xatcho‘p tugmasini bosing."));
}

function renderDocuments() {
  if (!state.authenticated) return renderAuthPrompt("NB Hujjatlarim", "Har bir talaba uchun alohida shtrix-kodli (boshqa shaxs ishlata olmaydigan) rasmiy NB PDF ko‘chirmalari.");
  const reqs = state.registrations.filter(r => r.needsDocument && eventById(r.eventId));
  const cards = reqs.map(r => {
    const e = eventById(r.eventId), order = state.orders[e.id];
    const ready = Boolean(r.attended && order);
    const status = ready ? (r.usedAt ? "Ustoz/Mas’ul qabul qilgan ✓" : "Shaxsiy shtrix-kodli NB PDF tayyor") : r.attended ? "Universitet buyrug‘i kutilmoqda" : "Tadbirga borganlik tasdig‘i kutilmoqda";
    return `<article class="doc-card">
      <div class="doc-icon">${icon("file")}</div>
      <h3>${h(e.title)}</h3>
      <p>${dateText(e.date, true)} · ${h(e.time)} – ${h(e.endTime)}<br><strong>${h(r.name)}</strong> (${h(r.studentId)}) · ${h(r.group)}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0">
        <span class="status-badge ${ready ? "" : "pending"}">${icon(ready ? "check-circle" : "clock")}${h(status)}</span>
        ${r.aiVerified ? `<span class="ai-status-pill verified">🤖 AI Yuz (${r.aiConfidence}%)</span>` : ""}
      </div>
      ${ready ? `<div><span class="doc-verify-pill">Shaxsiy shtrix-kod: ${h(r.verifyCode)}</span></div>` : ""}
      <div class="doc-bottom">
        <small>${order ? `Buyruq № ${h(order.number)}<br>${dateText(order.date, true)}` : "Buyruq kiritilmagan"}</small>
        ${ready ? `<button type="button" class="button button-primary button-small" data-action="download-certificate" data-id="${h(e.id)}">${icon("download")}Shaxsiy NB PDF</button>`
          : `<button type="button" class="button button-light button-small" data-action="ticket" data-id="${h(e.id)}">${icon("qr")}QR Chipta</button>`}
      </div>
    </article>`;
  }).join("");

  main.innerHTML = pageHeading("NB Yopish Hujjatlarim", "Har bir talaba IDsiga qat’iy bog‘langan Code-128 shtrix-kodli shaxsiy NB ko‘chirmalari — boshqa talaba foydalana olmaydi.",
    ["admin", "tutor"].includes(state.role) ? `<button type="button" class="button button-primary" data-action="verify-nb">${icon("shield")}NB shtrix-kodini tekshirish</button>` : "") +
    `<div class="info-banner">${icon("shield")}<span><strong>Qanday himoyalangan?</strong> Tizim talaba tadbirga haqiqatan borganini (QR Check-in + AI yuz isboti) tekshiradi. Universitet buyrug‘i yuklangach, faqat o‘sha talabaning IDsi bilan ishlaydigan bir martalik shtrix-kodli PDF ochiladi.</span></div>` +
    (cards ? `<div class="doc-grid">${cards}</div>` : emptyState("NB so‘rovlari yo‘q", "Tadbirga yozilayotganda “NB hujjati kerak” katakchasini belgilang.", `<a class="button button-light" href="#registrations">Mening ishtirokim</a>`));
}

/* =========================== ANNUAL SOCIAL ACTIVITY PORTFOLIO =========================== */
function renderPortfolio() {
  if (!state.authenticated) return renderAuthPrompt("Ijtimoiy faollik portfeli", "Yil davomida tadbirlarda tushgan rasmlaringiz to‘planib, yil oxirida rasmiy ijtimoiy faollik hisoboti (PDF) shakllanadi.");
  const confirmed = state.registrations.filter(r => r.attended && eventById(r.eventId));
  const curYear = tashkentTodayStr().slice(0, 4);
  const years = [...new Set([curYear, ...confirmed.map(r => eventById(r.eventId).date.slice(0, 4))])].sort().reverse();
  if (!years.includes(portfolioYear)) portfolioYear = curYear;

  const entries = confirmed.map(r => ({ r, e: eventById(r.eventId) })).filter(x => x.e.date.startsWith(portfolioYear + "-")).sort((a, b) => b.e.date.localeCompare(a.e.date));
  const regIds = new Set(entries.map(x => x.r.id));
  const reports = state.evidence.filter(ev => regIds.has(ev.registrationId));

  const me = state.leaderboard.find(l => l.id === state.profile.id) || { points: 0, level: "Boshlovchi", attendedCount: confirmed.length, evidenceCount: state.evidence.length, aiEvidenceCount: 0, organizedCount: 0 };
  const nextMilestone = me.points < 35 ? 35 : me.points < 70 ? 70 : me.points < 120 ? 120 : 200;
  const pct = Math.min(100, Math.round((me.points / nextMilestone) * 100));

  main.innerHTML = pageHeading("Ijtimoiy Faollik Portfeli", `${state.profile.name} (${state.profile.id}) · ${state.profile.group} · ${portfolioYear}-yil`,
    `<button type="button" class="button button-light no-print" data-action="download-portfolio-pdf" data-year="${h(portfolioYear)}">${icon("download")}Yillik Hisobot PDF</button>
     <button type="button" class="button button-primary no-print" data-action="add-evidence">${icon("upload")}Tadbir rasmini joylash</button>`) +
    `<div class="xp-banner">
      <div>
        <span class="status-badge gold">${icon("award")}${h(me.level)} · ${me.points} ijtimoiy faollik balli</span>
        <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${pct}%"></div></div>
        <small style="display:block;margin-top:6px;color:var(--muted)">Yil oxirida grant va stipendiyalar uchun to‘planadigan indeks (Qatnashuv +20, Foto isbot +15, AI Yuz tasdig‘i +5, Tashkil etish +30)</small>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap" class="no-print">
        <a class="button button-ghost button-small" href="#gallery">${icon("camera")}Siz tushgan rasmlar</a>
        <a class="button button-light button-small" href="#leaderboard">${icon("trophy")}Reyting</a>
      </div>
    </div>` +
    `<div class="portfolio-tools no-print">
      <label for="portfolioYear"><strong>O‘quv / faollik yili:</strong></label>
      <select id="portfolioYear">${years.map(y => `<option ${y === portfolioYear ? "selected" : ""}>${h(y)}</option>`).join("")}</select>
      ${entries.length ? `<button type="button" class="button button-light button-small" data-action="print-portfolio">${icon("printer")}Chop etish</button>` : ""}
    </div>` +
    `<div class="summary-chips">
      <span class="summary-chip"><strong>${entries.length}</strong>tasdiqlangan tadbir</span>
      <span class="summary-chip"><strong>${reports.length}</strong>foto/video isbot</span>
      <span class="summary-chip"><strong>${reports.filter(r => r.aiVerified).length}</strong>AI yuz tasdiqlagan</span>
    </div>` +
    (entries.length ? `<section class="panel"><div class="panel-heading"><h2>Tasdiqlangan ishtiroklar (${portfolioYear})</h2></div><div class="portfolio-list">
      ${entries.map(({ r, e }) => `<article>
        <span class="portfolio-date">${dateParts(e.date).day}<small>${dateParts(e.date).month}</small></span>
        <div><h3>${h(e.title)}</h3><p>${h(e.university)} · ${e.scope === "inter" ? "Universitetlararo" : "Universitet ichida"}</p></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${r.aiVerified ? `<span class="ai-status-pill verified">🤖 AI Yuz (${r.aiConfidence}%)</span>` : ""}
          <span class="status-badge">${icon("check-circle")}Tasdiqlangan</span>
        </div>
      </article>`).join("")}
    </div></section>` : emptyState("Bu yil uchun tasdiqlangan ishtirok yo‘q", "Tadbirga kelganingizda QR chiptangizni skanerlating yoki AI orqali tadbirdagi rasmingizni tasdiqlang.")) +
    (reports.length ? `<section class="panel"><div class="panel-heading"><h2>Tadbirdagi foto va video isbotlarim</h2></div><div class="media-grid">
      ${reports.map(item => {
        const title = eventById(item.eventId)?.title || "Tadbir";
        return `<article class="media-card">
          ${item.type.startsWith("video/") ? `<video controls preload="metadata" src="${h(mediaUrl(item.url))}"></video>` : `<img loading="lazy" src="${h(mediaUrl(item.url))}" alt="${h(title)}">`}
          <div class="media-card-body">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <span class="ai-status-pill ${item.aiVerified ? "verified" : ""}" style="font-size:11px">${item.aiVerified ? `🤖 AI Yuz Tasdiqlagan (${item.aiConfidence}%)` : "Qo‘lda yuklangan"}</span>
            </div>
            <h3>${h(title)}</h3>
            <p>${h(item.note)}</p>
            <div class="media-card-foot">
              <small style="color:var(--subtle)">${formatDateTime(item.createdAt)}</small>
              <button type="button" class="text-link no-print" style="color:var(--danger)" data-action="delete-evidence" data-id="${h(item.id)}">${icon("trash")}O‘chirish</button>
            </div>
          </div>
        </article>`;
      }).join("")}
    </div></section>` : "");
}

function showEvidenceModal() {
  const eligible = state.registrations.map(r => ({ r, e: eventById(r.eventId) })).filter(x => x.e && x.r.attended);
  if (!eligible.length) return toast("Avval biror tadbirdagi qatnashuvingiz tasdiqlangan bo‘lishi kerak (yoki AI Rasmlarim orqali toping).", "error");
  showDialog(modalHead("Tadbirga borganlik isboti (Foto/Video)", "Rasm yuklanganda AI yuzingizni tekshiradi va rasmga tushib qolgan do‘stlaringizga ham avtomatik yuboradi!") + `
    <div class="dialog-body">
      <form id="evidenceForm" class="dialog-form">
        <div class="field"><label for="evidenceEvent">Tadbir *</label>
          <select id="evidenceEvent" name="eventId">${eligible.map(x => `<option value="${h(x.e.id)}">${h(x.e.title)}</option>`).join("")}</select>
        </div>
        <div class="field"><label for="evidenceFile">Foto yoki video *</label>
          <input id="evidenceFile" name="file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" required>
          <small>JPG, PNG, WebP, MP4, WebM (15 MB gacha). Rasm bo‘lsa AI yuzingizni avtomatik tasdiqlaydi!</small>
        </div>
        <div class="field"><label for="evidenceNote">Tadbirda qanday ishtirok etdingiz? *</label>
          <textarea id="evidenceNote" name="note" required minlength="15" maxlength="600" placeholder="Masalan: Jamoamiz bilan loyiha taqdimoti o‘tkazdik va faol qatnashdik."></textarea>
        </div>
        <label class="check-field"><input type="checkbox" name="shareToGallery" checked>
          <span><strong>Umumiy tadbir galereyasiga ham ulashish</strong><small>Agar rasmda do‘stlaringiz ham tushib qolgan bo‘lsa, AI ularga rasmni o‘zi topib yuboradi.</small></span>
        </label>
        <div id="evidenceAiProgress" class="ai-progress"></div>
        <p class="form-error" role="alert"></p>
        <div class="dialog-footer">
          <button type="button" class="button button-light" data-action="close">Bekor qilish</button>
          <button type="submit" class="button button-primary">${icon("sparkles")}AI tekshiruv bilan yuklash</button>
        </div>
      </form>
    </div>`);
}

/* =========================== LEADERBOARD, CREATE/TUTOR APPLICATION, MANAGE, REVIEW, ANALYTICS, SETTINGS =========================== */
function renderLeaderboard() {
  const board = state.leaderboard || [];
  main.innerHTML = pageHeading("Ijtimoiy Faollik Reytingi", "Eng faol talabalar: Qatnashuv (+20), Foto isbot (+15), AI yuz tasdig‘i (+5), Tadbir tashkil etish (+30), Sharh (+5).") +
    `<section class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>O‘rin</th><th>Ishtirokchi</th><th>Universitet</th><th>Qatnashuv</th><th>AI Foto / Tashabbus</th><th>Daraja</th><th>Ball</th></tr></thead>
      <tbody>${board.map((u, idx) => `<tr ${u.id === state.profile?.id ? 'style="background:var(--accent-soft)"' : ""}>
        <td><span class="rank-pill ${idx < 3 ? "rank-" + (idx + 1) : ""}">${idx + 1}</span></td>
        <td><strong>${h(u.name)}</strong><span class="table-sub">${h(u.group || ROLE_NAMES[u.role])}</span></td>
        <td>${h(u.university)}</td>
        <td>${u.attendedCount} ta</td>
        <td>${u.evidenceCount} isbot (${u.aiEvidenceCount} AI) · ${u.organizedCount} tadbir</td>
        <td><span class="status-badge ${u.points >= 70 ? "gold" : "info"}">${h(u.level)}</span></td>
        <td><strong style="font-size:16px;color:var(--accent)">${u.points}</strong></td>
      </tr>`).join("")}</tbody></table></div></section>`;
}

function eventFormMarkup(ev = null) {
  const today = tashkentTodayStr();
  const isEdit = Boolean(ev);
  const defaultType = ev?.organizerType || (state.role === "tutor" ? "Tyutor" : state.role === "organizer" ? "Tashkilotchi" : state.role === "admin" ? "Mas’ul" : "Talaba");
  return `<form id="${isEdit ? "editEventForm" : "createForm"}" ${isEdit ? `data-id="${h(ev.id)}"` : ""} class="${isEdit ? "dialog-form" : "panel"}">
    <h2 class="form-section-title"><span>01</span>Tadbir arizasi haqida</h2>
    <div class="form-grid">
      <div class="field field-full"><label for="eventTitle">Tadbir nomi <span class="required">*</span></label>
        <input id="eventTitle" name="title" required minlength="5" maxlength="120" value="${h(ev?.title || "")}" placeholder="Masalan: KI-21 guruhi uchun ma’naviy-ma’rifiy uchrashuv"></div>
      <div class="field"><label for="eventCategory">Yo‘nalish <span class="required">*</span></label>
        <select id="eventCategory" name="category">${CATEGORIES.filter(c => c.id !== "all").map(c => `<option value="${c.id}" ${ev?.category === c.id ? "selected" : ""}>${h(c.label)}</option>`).join("")}</select></div>
      <div class="field"><label for="eventScope">Tadbir ko‘lami <span class="required">*</span></label>
        <select id="eventScope" name="scope"><option value="internal" ${ev?.scope === "internal" ? "selected" : ""}>Universitet ichida</option><option value="inter" ${ev?.scope === "inter" ? "selected" : ""}>Universitetlararo</option></select></div>
      <div class="field field-full"><label for="targetGroups">Maqsadli talaba guruhlari (tyutor/ustozlar uchun)</label>
        <input id="targetGroups" name="targetGroups" maxlength="120" value="${h(ev?.targetGroups || "")}" placeholder="Masalan: KI-21, KI-22, DI-22 yoki Barcha 1-kurslar"></div>
      <div class="field field-full"><label for="eventCover">Muqova rasmi / afisha (ixtiyoriy)</label>
        <input id="eventCover" name="cover" type="file" accept="image/jpeg,image/png,image/webp"></div>
      <div class="field field-full"><div class="field-label-row"><label for="eventDescription">Tadbir maqsadi va dasturi <span class="required">*</span></label><button type="button" class="button button-ghost button-small" data-action="ai-draft-event">${icon("sparkles")}AI bilan tavsif yozish</button></div>
        <textarea id="eventDescription" name="description" required minlength="20" maxlength="4000" placeholder="Tadbir dasturi, kutilayotgan natija va ishtirok shartlarini yozing...">${h(ev?.description || "")}</textarea></div>
    </div>

    <h2 class="form-section-title"><span>02</span>Vaqt, joy va NB formati</h2>
    <div class="form-grid">
      <div class="field"><label for="eventDate">Sana <span class="required">*</span></label><input id="eventDate" name="date" type="date" required ${isEdit ? "" : `min="${today}"`} value="${h(ev?.date || "")}"></div>
      <div class="field"><label for="eventCapacity">Kutilayotgan ishtirokchilar soni <span class="required">*</span></label><input id="eventCapacity" name="capacity" type="number" required min="1" max="10000" value="${h(ev?.capacity || 50)}"></div>
      <div class="field"><label for="eventTime">Boshlanish vaqti <span class="required">*</span></label><input id="eventTime" name="time" type="time" required value="${h(ev?.time || "10:00")}"></div>
      <div class="field"><label for="eventEndTime">Tugash vaqti <span class="required">*</span></label><input id="eventEndTime" name="endTime" type="time" required value="${h(ev?.endTime || "12:00")}"></div>
      <div class="field field-full"><label for="eventUniversity">Universitet <span class="required">*</span></label><select id="eventUniversity" name="university">${universityOptions(ev?.university || state.profile?.university)}</select></div>
      <div class="field field-full"><label for="eventLocation">So‘ralayotgan zal / manzil <span class="required">*</span></label><input id="eventLocation" name="location" required minlength="3" maxlength="150" value="${h(ev?.location || "")}" placeholder="Bino, qavat yoki xona raqami"></div>
      <label class="check-field field-full"><input type="checkbox" name="orderNeeded" ${ev?.orderNeeded || state.role === "tutor" ? "checked" : ""}>
        <span><strong>Darsdan ozod qilish (NB) buyrug‘i kerak</strong><small>Tasdiqlangach mas’ul buyruq PDF yuklaydi va borgan talabalar shaxsiy shtrix-kodli NB PDF oladi.</small></span></label>
      <label class="check-field"><input type="checkbox" name="teamEnabled" ${ev?.teamEnabled ? "checked" : ""}>
        <span><strong>Jamoaviy qatnashuvni yoqish</strong></span></label>
      <div class="field"><label for="teamMaxSize">Jamoa hajmi</label><input id="teamMaxSize" name="teamMaxSize" type="number" min="2" max="10" value="${h(ev?.teamMaxSize || 4)}"></div>
    </div>

    <h2 class="form-section-title"><span>03</span>Ariza beruvchi (Tyutor / Tashkilotchi)</h2>
    <div class="form-grid">
      <div class="field"><label for="eventOrganizer">Ism / kafedra / klub <span class="required">*</span></label><input id="eventOrganizer" name="organizer" required minlength="3" maxlength="100" value="${h(ev?.organizer || state.profile?.name || "")}"></div>
      <div class="field"><label for="eventOrganizerType">Ariza beruvchi turi</label>
        <select id="eventOrganizerType" name="organizerType">${["Tyutor", "Ustoz", "Tashkilotchi", "Talaba", "Mas’ul"].map(t => `<option ${defaultType === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    </div>

    <p class="form-error" role="alert" style="margin-top:14px"></p>
    <div class="form-actions">
      ${isEdit ? `<button type="button" class="button button-light" data-action="close">Bekor qilish</button>` : `<a class="button button-light" href="#events">Orqaga</a>`}
      <button type="submit" class="button button-primary">${isEdit ? "Saqlash" : "Arizani mas’ulga yuborish"} ${icon("arrow-right")}</button>
    </div>
  </form>`;
}

function renderCreate() {
  if (!state.authenticated) return renderAuthPrompt("Tyutor / Tadbir arizasi", "Tadbir uyushtirmoqchi bo‘lgan tyutorlar, ustozlar va talabalar shu yerdan rasmiy ariza yuboradi.");
  main.innerHTML = pageHeading("Tyutor / Tadbir Tashkil Etish Arizasi", "Tadbir o‘tkazish, zal band qilish va NB buyrug‘ini so‘rash uchun ariza to‘ldiring.") +
    `<div class="form-layout">${eventFormMarkup(null)}
      <aside class="process-aside">
        <h3>Tyutor arizasi jarayoni</h3>
        ${[
          ["Ariza yuboriladi", "Tyutor guruhlar, sana, zal va NB zaruratini belgilab ariza beradi."],
          ["Mas’ul tasdiqlaydi", "Yoshlar bilan ishlash mas’uli tasdiqlagach tadbir barcha talabalarga ochiladi."],
          ["QR & AI Davomat", "Tadbirda QR skaner va AI fotogalereya orqali qaysi talaba borganligi aniq qayd etiladi."],
          ["NB PDF & Yillik Portfel", "Buyruq PDF yuklangach talabalar shtrix-kodli NB hujjatini oladi va yil oxirida ballar jamlanadi."]
        ].map(([t, d], i) => `<div class="process-step"><span class="step-number">${i + 1}</span><div><strong>${t}</strong><p>${d}</p></div></div>`).join("")}
      </aside>
    </div>`;
}

function showEditEventModal(id) {
  const ev = eventById(id);
  if (!ev) return;
  showDialog(modalHead("Tadbirni tahrirlash", ev.title) + `<div class="dialog-body">${eventFormMarkup(ev)}</div>`);
}

function renderManage() {
  if (!state.authenticated) return renderAuthPrompt("Tadbirlarim & Check-in", "O‘z tadbirlaringiz ishtirokchilarini boshqarish va QR check-in qilish.");
  const mine = state.role === "admin" ? state.events : state.events.filter(e => e.ownerId === state.profile.id);
  main.innerHTML = pageHeading("Tadbirlarim & Check-in", "QR chiptalarni skanerlang, guruh rasmlarini AI galereyaga yuklang va ishtirokchilarni boshqaring.",
    `<a class="button button-primary" href="#create">${icon("plus")}Yangi ariza</a>`) +
    (mine.length ? `<section class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Tadbir</th><th>Sana</th><th>Holat</th><th>Ishtirokchi</th><th>Amallar</th></tr></thead>
      <tbody>${mine.map(e => `<tr>
        <td><button type="button" class="text-link table-title" data-action="detail" data-id="${h(e.id)}">${h(e.title)}</button><span class="table-sub">${h(e.location)}</span></td>
        <td>${dateText(e.date)}<span class="table-sub">${h(e.time)} – ${h(e.endTime)}</span></td>
        <td>${statusMarkup(e.status)}</td>
        <td><strong>${e.participants}</strong> / ${e.capacity}</td>
        <td><div class="row-actions">
          ${e.status === "approved" ? `<button type="button" class="button button-primary button-small" data-action="checkin-modal" data-id="${h(e.id)}">${icon("qr")}Check-in</button>
          <button type="button" class="button button-ghost button-small" data-action="open-gallery-upload" data-id="${h(e.id)}" title="AI Galereyaga rasm yuklash">${icon("camera")}</button>
          <button type="button" class="button button-light button-small" data-action="participants" data-id="${h(e.id)}">${icon("users")}Ro‘yxat</button>
          <button type="button" class="button button-light button-small" data-action="announce-modal" data-id="${h(e.id)}" title="E’lon">${icon("megaphone")}</button>` : ""}
          <button type="button" class="button button-light button-small" data-action="edit-event" data-id="${h(e.id)}" title="Tahrirlash">${icon("edit")}</button>
          <button type="button" class="button button-danger button-small" data-action="delete-event" data-id="${h(e.id)}" title="O‘chirish">${icon("trash")}</button>
        </div></td>
      </tr>`).join("")}</tbody></table></div></section>`
      : emptyState("Sizda hali tadbir yo‘q", "Tyutor yoki Tashkilotchi sifatida yangi tadbir arizasi yuboring.", `<a class="button button-primary" href="#create">${icon("plus")}Ariza yuborish</a>`));
}

async function showParticipantsModal(id) {
  const ev = eventById(id);
  if (!ev) return;
  try {
    const { registrations, waitlist } = await api(`/api/events/${encodeURIComponent(id)}/roster`);
    const attendedCount = registrations.filter(r => r.attended).length;
    showDialog(modalHead("Ishtirokchilar ro‘yxati", `${ev.title} · ${registrations.length} yozilgan, ${attendedCount} borgan`) + `
      <div class="dialog-body">
        ${registrations.length ? `<div class="table-wrap"><table class="data-table">
          <thead><tr><th>Ishtirokchi</th><th>Chipta</th><th>Qatnashuv / AI</th><th>Amal</th></tr></thead>
          <tbody>${registrations.map(r => `<tr>
            <td><strong>${h(r.name)}</strong><span class="table-sub">${h(r.studentId)} · ${h(r.group)}</span></td>
            <td><code>${h(r.code)}</code></td>
            <td><span class="status-badge ${r.attended ? "" : "pending"}">${r.attended ? "Borgan ✓" : "Kutilmoqda"}</span>
              ${r.aiVerified ? `<span class="ai-status-pill verified" style="font-size:10px;padding:2px 6px;margin-left:4px">🤖 AI ${r.aiConfidence}%</span>` : ""}</td>
            <td><button type="button" class="button ${r.attended ? "button-light" : "button-primary"} button-small"
              data-action="toggle-attendance" data-id="${h(id)}" data-reg="${h(r.id)}" data-present="${!r.attended}">${r.attended ? "Bekor" : "Borgan"}</button></td>
          </tr>`).join("")}</tbody></table></div>` : `<p class="panel-description">Hali hech kim ro‘yxatdan o‘tmagan.</p>`}
        ${waitlist.length ? `<div class="sub-section"><h3>${icon("clock")}Kutish ro‘yxati (${waitlist.length})</h3>
          <div class="comment-list">${waitlist.map((w, i) => `<div class="comment-item"><strong>#${i + 1} ${h(w.name)}</strong> · ${h(w.student_id)} (${h(w.group_name)})</div>`).join("")}</div></div>` : ""}
        <div class="dialog-footer split">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${registrations.length ? `<button type="button" class="button button-light" data-action="export-csv" data-id="${h(id)}">${icon("download")}CSV</button>` : ""}
            <button type="button" class="button button-ghost" data-action="checkin-modal" data-id="${h(id)}">${icon("qr")}QR Skaner</button>
          </div>
          <button type="button" class="button button-primary" data-action="close">Yopish</button>
        </div>
      </div>`);
  } catch (err) { toast(err.message, "error"); }
}

function showCheckinModal(id) {
  const ev = eventById(id);
  if (!ev) return;
  const hasCam = "BarcodeDetector" in window && navigator.mediaDevices?.getUserMedia;
  showDialog(modalHead("Tezkor QR Check-in Terminali", ev.title) + `
    <div class="dialog-body">
      ${hasCam ? `<div style="margin-bottom:12px"><video id="scannerVideo" class="scanner-video" playsinline muted hidden></video>
        <button type="button" class="button button-ghost button-full" id="startCamBtn" data-action="start-camera" data-id="${h(id)}">${icon("qr")}Kamera bilan QR skanerlash</button></div>` : ""}
      <form id="checkinForm" data-id="${h(id)}" class="dialog-form">
        <div class="field"><label for="checkinCode">Chipta kodi</label><input id="checkinCode" name="ticket" required maxlength="32" placeholder="RNS-HCK-103" autocomplete="off" autofocus></div>
        <p class="form-error" role="alert"></p>
        <div id="checkinFeedback"></div>
        <div class="dialog-footer split">
          <button type="button" class="button button-light" data-action="participants" data-id="${h(id)}">${icon("users")}Ro‘yxat</button>
          <button type="submit" class="button button-primary">${icon("check")}Tasdiqlash</button>
        </div>
      </form>
    </div>`);
}

function showAnnounceModal(id) {
  const ev = eventById(id);
  if (!ev) return;
  showDialog(modalHead("Ishtirokchilarga e’lon yuborish", ev.title) + `<div class="dialog-body"><form id="announceForm" data-id="${h(id)}" class="dialog-form">
    <div class="field"><label for="annTitle">Sarlavha *</label><input id="annTitle" name="title" required minlength="3" maxlength="120" autofocus></div>
    <div class="field"><label for="annBody">Xabar *</label><textarea id="annBody" name="body" required minlength="5" maxlength="1000"></textarea></div>
    <p class="form-error" role="alert"></p>
    <div class="dialog-footer"><button type="button" class="button button-light" data-action="close">Bekor qilish</button><button type="submit" class="button button-primary">${icon("megaphone")}Yuborish</button></div>
  </form></div>`);
}

async function renderReview() {
  if (!state.authenticated || state.role !== "admin") {
    main.innerHTML = pageHeading("Mas’ul paneli", "Tyutor arizalarini tasdiqlash, NB buyruqlarini yuklash va foydalanuvchi rollarini boshqarish.") +
      `<section class="panel" style="max-width:560px;margin:20px auto;text-align:center;padding:34px 24px">
        ${icon("shield")}<h2 style="margin:12px 0 8px">Faqat Universitet Mas’uli uchun</h2>
        <p class="panel-description">Bu bo‘limga faqat mas’ul huquqiga ega hisob bilan kirish mumkin.</p>
        ${!state.authenticated ? `<button type="button" class="button button-primary" data-action="open-auth">Mas’ul hisobiga kirish</button>` : `<a class="button button-light" href="#events">Tadbirlarga qaytish</a>`}
      </section>`;
    return;
  }
  const pending = state.events.filter(e => e.status === "pending");
  const approved = state.events.filter(e => e.status === "approved");
  const rejected = state.events.filter(e => e.status === "rejected");
  const docsEvents = approved.filter(e => e.orderNeeded || state.orders[e.id]);
  const list = reviewTab === "orders" ? docsEvents : reviewTab === "pending" ? pending : reviewTab === "approved" ? approved : rejected;

  main.innerHTML = pageHeading("Mas’ul paneli", "Tyutor arizalarini ko‘rib chiqing, NB buyruq PDF yuklang, shtrix-kodlarni tekshiring va foydalanuvchi rollarini boshqaring.",
    `<button type="button" class="button button-light" data-action="open-create-user">${icon("plus")}Yangi hisob yaratish</button>
     <button type="button" class="button button-primary" data-action="verify-nb">${icon("shield")}NB shtrix-kodini tekshirish</button>`) +
    `<div class="summary-chips">
      <span class="summary-chip"><strong>${pending.length}</strong>yangi ariza</span>
      <span class="summary-chip"><strong>${approved.length}</strong>tasdiqlangan</span>
      <span class="summary-chip"><strong>${Object.keys(state.orders).length}</strong>NB buyruq PDF</span>
    </div>
    <div class="review-tabs">
      ${[["pending", "Yangi arizalar", pending.length], ["approved", "Tasdiqlangan", approved.length], ["rejected", "Rad etilgan", rejected.length], ["orders", "NB Buyruqlar", docsEvents.length], ["users", "Foydalanuvchilar & Rollar", ""]].map(([id, label, cnt]) =>
        `<button type="button" class="review-tab ${reviewTab === id ? "selected" : ""}" data-action="review-tab" data-tab="${id}">${label}${cnt !== "" ? `<span>${cnt}</span>` : ""}</button>`).join("")}
    </div>` +
    (reviewTab === "users"
      ? `<section class="panel" id="adminUsersPanel"><p class="panel-description">Foydalanuvchilar ro‘yxati yuklanmoqda...</p></section>`
      : list.length ? `<section class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Tadbir / Ariza beruvchi</th><th>Sana</th><th>${reviewTab === "orders" ? "Buyruq" : reviewTab === "rejected" ? "Sabab" : "Guruh / Joy"}</th><th>Amallar</th></tr></thead>
      <tbody>${list.map(e => {
        const order = state.orders[e.id];
        let actions = "";
        if (reviewTab === "pending") {
          actions = `<button type="button" class="button button-danger button-small" data-action="decision" data-decision="rejected" data-id="${h(e.id)}">${icon("x")}Rad etish</button>
            <button type="button" class="button button-primary button-small" data-action="decision" data-decision="approved" data-id="${h(e.id)}">${icon("check")}Tasdiqlash</button>`;
        } else if (reviewTab === "orders") {
          actions = `${order ? `<button type="button" class="button button-light button-small" data-action="download-order" data-id="${h(e.id)}">${icon("download")}</button>` : ""}
            <button type="button" class="button ${order ? "button-light" : "button-primary"} button-small" data-action="upload-order" data-id="${h(e.id)}">${icon(order ? "refresh" : "upload")}${order ? "Almashtirish" : "PDF yuklash"}</button>`;
        } else if (reviewTab === "rejected") {
          actions = `<button type="button" class="button button-light button-small" data-action="decision" data-decision="approved" data-id="${h(e.id)}">${icon("check")}Qayta tasdiqlash</button>
            <button type="button" class="button button-danger button-small" data-action="delete-event" data-id="${h(e.id)}">${icon("trash")}</button>`;
        } else {
          actions = `<button type="button" class="button button-primary button-small" data-action="checkin-modal" data-id="${h(e.id)}">${icon("qr")}Check-in</button>
            <button type="button" class="button button-light button-small" data-action="participants" data-id="${h(e.id)}">${icon("users")}Ro‘yxat</button>`;
        }
        return `<tr>
          <td><button type="button" class="text-link table-title" data-action="detail" data-id="${h(e.id)}">${h(e.title)}</button><span class="table-sub">${h(e.organizer)} (${h(e.organizerType)})</span></td>
          <td>${dateText(e.date)}<span class="table-sub">${h(e.time)} – ${h(e.endTime)}</span></td>
          <td>${reviewTab === "orders" ? `<span class="status-badge ${order ? "" : "pending"}">${order ? "№ " + h(order.number) : "Yuklanmagan"}</span>` : reviewTab === "rejected" ? `<span class="table-sub">${h(e.reviewNote || "—")}</span>` : `<strong>${e.participants}/${e.capacity}</strong><span class="table-sub">${h(e.targetGroups || "Barchaga")}</span>`}</td>
          <td><div class="row-actions">${actions}</div></td>
        </tr>`;
      }).join("")}</tbody></table></div></section>` : emptyState("Bu bo‘limda yozuv yo‘q", "Yangi arizalar shu yerda ko‘rinadi."));

  if (reviewTab === "users") await loadAdminUsers();
}

async function loadAdminUsers() {
  const panel = $("#adminUsersPanel");
  if (!panel) return;
  try {
    const { users } = await api("/api/admin/users");
    panel.innerHTML = `<div class="panel-heading"><h2>Barcha foydalanuvchilar (${users.length})</h2>
      <button type="button" class="button button-primary button-small" data-action="open-create-user">${icon("plus")}Tyutor / xodim qo‘shish</button></div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Foydalanuvchi</th><th>ID / Login</th><th>Guruh / Universitet</th><th>Rol so‘rovi</th><th>Joriy rol</th></tr></thead>
        <tbody>${users.map(u => `<tr>
          <td><strong>${h(u.name)}</strong>${u.face_enrolled_at ? `<span class="table-sub">🤖 Face ID faol</span>` : ""}</td>
          <td><code>${h(u.id)}</code><span class="table-sub">@${h(u.login)}</span></td>
          <td>${h(u.group_name)}<span class="table-sub">${h(u.university)}</span></td>
          <td>${u.requested_role ? `<span class="status-badge pending">${h(ROLE_NAMES[u.requested_role] || u.requested_role)} so‘ragan</span>` : "—"}</td>
          <td>${u.id === state.profile.id ? `<span class="status-badge info">Mas’ul (Siz)</span>` : `<select class="filter-select" style="min-height:36px;padding:0 8px" data-action="change-user-role" data-user-id="${h(u.id)}">
            ${["student", "organizer", "tutor", "admin"].map(r => `<option value="${r}" ${u.role === r ? "selected" : ""}>${ROLE_NAMES[r]}</option>`).join("")}
          </select>`}</td>
        </tr>`).join("")}</tbody></table></div>`;
  } catch (err) {
    panel.innerHTML = `<p class="form-error">${h(err.message)}</p>`;
  }
}

function showCreateUserModal() {
  showDialog(modalHead("Yangi foydalanuvchi hisobi yaratish", "Universitet tyutori, tashkilotchisi, mas’uli yoki talabasi uchun rasmiy hisob oching.") + `
    <div class="dialog-body"><form id="adminCreateUserForm" class="dialog-form">
      <div class="form-grid">
        <div class="field field-full"><label for="nuName">F.I.Sh. *</label><input id="nuName" name="name" required minlength="3" maxlength="80" autofocus></div>
        <div class="field"><label for="nuLogin">Login *</label><input id="nuLogin" name="login" required pattern="[a-zA-Z0-9._-]{3,32}" placeholder="ali_tutor"></div>
        <div class="field"><label for="nuPass">Parol (min 6) *</label><input id="nuPass" name="password" type="password" required minlength="6"></div>
        <div class="field"><label for="nuRole">Rol *</label><select id="nuRole" name="role"><option value="tutor">Tyutor</option><option value="organizer">Tashkilotchi</option><option value="student">Talaba</option><option value="admin">Mas’ul</option></select></div>
        <div class="field"><label for="nuId">Universitet ID (ixtiyoriy)</label><input id="nuId" name="id" maxlength="32" placeholder="TUT-2026-02"></div>
        <div class="field"><label for="nuGroup">Guruh / Kafedra *</label><input id="nuGroup" name="group" required maxlength="60" placeholder="KI-21 yoki Kafedra"></div>
        <div class="field"><label for="nuUniv">Universitet *</label><select id="nuUniv" name="university">${universityOptions()}</select></div>
      </div>
      <p class="form-error" role="alert"></p>
      <div class="dialog-footer"><button type="button" class="button button-light" data-action="close">Bekor qilish</button>
        <button type="submit" class="button button-primary">${icon("check")}Hisobni yaratish</button></div>
    </form></div>`);
}

function showDecisionModal(id, decision) {
  const ev = eventById(id), approve = decision === "approved";
  if (!ev) return;
  showDialog(modalHead(approve ? "Tadbir arizasini tasdiqlash" : "Arizani rad etish", ev.title) + `<div class="dialog-body">
    <form id="decisionForm" data-id="${h(id)}" data-decision="${approve ? "approved" : "rejected"}" class="dialog-form">
      <div class="field"><label for="decisionNote">${approve ? "Izoh (ixtiyoriy)" : "Rad etish sababi *"}</label>
        <textarea id="decisionNote" name="note" ${approve ? "" : 'required minlength="5"'} maxlength="500" autofocus></textarea></div>
      <p class="form-error" role="alert"></p>
      <div class="dialog-footer"><button type="button" class="button button-light" data-action="close">Orqaga</button>
        <button type="submit" class="button ${approve ? "button-primary" : "button-danger"}">${approve ? "Tasdiqlash" : "Rad etish"}</button></div>
    </form></div>`);
}

function showUploadOrderModal(id) {
  const ev = eventById(id), order = state.orders[id], today = tashkentTodayStr();
  if (!ev) return;
  showDialog(modalHead("Universitet NB buyrug‘i PDFini yuklash", ev.title) + `<div class="dialog-body">
    <form id="orderForm" data-id="${h(id)}" class="dialog-form">
      <div class="form-grid">
        <div class="field"><label for="orderNumber">Buyruq raqami *</label><input id="orderNumber" name="number" required maxlength="50" value="${h(order?.number || "")}" autofocus></div>
        <div class="field"><label for="orderDate">Buyruq sanasi *</label><input id="orderDate" name="date" type="date" required max="${today}" value="${h(order?.date || today)}"></div>
        <div class="field field-full"><label for="orderFile">Buyruq PDF *</label><input id="orderFile" name="file" type="file" accept=".pdf,application/pdf" required></div>
      </div>
      <p class="form-error" role="alert"></p>
      <div class="dialog-footer"><button type="button" class="button button-light" data-action="close">Bekor</button>
        <button type="submit" class="button button-primary">${icon("upload")}PDFni biriktirish</button></div>
    </form></div>`);
}

function showVerifyNbModal() {
  showDialog(modalHead("Shaxsiy NB Shtrix-kodini Tekshirish", "Har bir shtrix-kod faqat 1 ta talaba IDsiga bog‘langan. (Namuna: NB26-ZKV1-0001 + ST-2026-001)") + `
    <div class="dialog-body">
      <form id="verifyNbForm" class="dialog-form">
        <div class="field"><label for="verifyCode">NB shtrix-kod raqami *</label><input id="verifyCode" name="code" required maxlength="60" placeholder="NB26-ZKV1-0001" autofocus></div>
        <div class="field"><label for="verifyStudent">Talaba guvohnomasidagi ID *</label><input id="verifyStudent" name="studentId" required maxlength="40" placeholder="ST-2026-001"></div>
        <p class="form-error" role="alert"></p>
        <div class="dialog-footer"><button type="button" class="button button-light" data-action="close">Yopish</button>
          <button type="submit" class="button button-primary">${icon("shield")}Tekshirish</button></div>
      </form>
    </div>`);
}

function renderAnalytics() {
  const a = state.analytics;
  if (!a) return;
  const s = a.summary;
  const catColors = { tech: "", science: "violet", culture: "orange", sport: "pink", volunteer: "teal" };
  const maxCat = Math.max(1, ...Object.values(a.byCategory).map(x => x.registrations));
  const maxUniv = Math.max(1, ...Object.values(a.byUniversity).map(x => x.participants));

  main.innerHTML = pageHeading("Platforma analitikasi", "Jonli statistika: davomat, AI yuz aniqlash natijalari, yo‘nalishlar va universitetlar faolligi.") +
    `<section class="stats-bar">
      <div class="stat"><span class="stat-icon blue">${icon("calendar")}</span><div><strong>${s.totalEvents}</strong><small>Tasdiqlangan tadbir (${s.pendingProposals} ariza)</small></div></div>
      <div class="stat"><span class="stat-icon teal">${icon("check-circle")}</span><div><strong>${s.attendanceRate}%</strong><small>Haqiqatan borganlar (${s.totalAttended}/${s.totalRegistrations})</small></div></div>
      <div class="stat"><span class="stat-icon violet">${icon("camera")}</span><div><strong>${s.galleryPhotos || 0} / ${s.aiFacesMatched || 0}</strong><small>Galereya rasmlari / AI topgan yuzlar</small></div></div>
      <div class="stat"><span class="stat-icon orange">${icon("file")}</span><div><strong>${s.docRequests}</strong><small>NB so‘rovlari (${s.ordersAttached} buyruq PDF)</small></div></div>
    </section>
    <div class="analytics-grid">
      <section class="panel"><div class="panel-heading"><h2>Yo‘nalishlar bo‘yicha qiziqish</h2></div><div class="bar-list">
        ${Object.entries(a.byCategory).map(([id, v]) => `<div class="bar-row"><div class="bar-head"><span>${h(categoryOf(id).label)} (${v.events})</span><span>${v.registrations} kishi</span></div>
          <div class="bar-track"><div class="bar-fill ${catColors[id] || ""}" style="width:${Math.round((v.registrations / maxCat) * 100)}%"></div></div></div>`).join("")}
      </div></section>
      <section class="panel"><div class="panel-heading"><h2>Universitetlar kesimida</h2></div><div class="bar-list">
        ${Object.entries(a.byUniversity).map(([name, v]) => `<div class="bar-row"><div class="bar-head"><span>${h(name)}</span><span>${v.participants} ishtirokchi</span></div>
          <div class="bar-track"><div class="bar-fill teal" style="width:${Math.round((v.participants / maxUniv) * 100)}%"></div></div></div>`).join("")}
      </div></section>
    </div>`;
}

function renderSettings() {
  if (!state.authenticated) return renderAuthPrompt("Sozlamalar", "Ko‘rinish va shaxsiy profil sozlamalari.");
  const p = state.profile;
  const choices = [
    { value: "light", name: "Oq rejim", desc: "Yorug‘ va tiniq", icon: "sun" },
    { value: "dark", name: "Qora rejim", desc: "Kechqurun qulay", icon: "moon" },
    { value: "system", name: "Qurilma rejimi", desc: "Tizimga mos", icon: "monitor" }
  ];
  main.innerHTML = pageHeading("Sozlamalar", "Ko‘rinish, AI Yuz ID va profil ma’lumotlari.") +
    `<div class="settings-layout">
      <section class="panel appearance-panel"><div class="panel-heading"><h2>Ko‘rinish</h2><span class="status-badge info">Avtomatik saqlanadi</span></div>
        <fieldset class="theme-choices"><legend class="sr-only">Rang rejimi</legend>${choices.map(c => `<label class="theme-choice">
          <input class="sr-only" type="radio" name="theme" value="${c.value}" ${state.settings.theme === c.value ? "checked" : ""}>
          <span class="theme-option-body"><span class="theme-mini theme-mini-${c.value}" aria-hidden="true"><span class="mini-sidebar"><i></i><i></i><i></i></span><span class="mini-page"><i class="mini-heading"></i><i class="mini-banner"></i><span class="mini-cards"><i></i><i></i><i></i></span></span></span>
          <span class="theme-option-name">${icon(c.icon)}<strong>${c.name}</strong><span class="theme-check">${icon("check")}</span></span>
          <span class="theme-option-description">${c.desc}</span></span></label>`).join("")}</fieldset>
      </section>
      <form id="settingsProfileForm" class="panel"><div class="panel-heading"><h2>Shaxsiy ma’lumotlar</h2><span class="status-badge info">${h(p.id)} · ${h(ROLE_NAMES[p.role])}</span></div>
        <div class="dialog-form">
          <div class="field"><label for="setName">Ism va familiya *</label><input id="setName" name="name" required minlength="3" maxlength="80" value="${h(p.name)}"></div>
          <div class="field"><label for="setGroup">Guruh / bo‘lim</label><input id="setGroup" name="group" maxlength="60" value="${h(p.group)}"></div>
          <div class="field"><label for="setUniv">Universitet</label><select id="setUniv" name="university">${universityOptions(p.university)}</select></div>
          <div class="field"><label for="setTg">Telegram</label><input id="setTg" name="telegram" maxlength="50" value="${h(p.telegram)}"></div>
          <div class="field"><label for="setBio">Bio</label><textarea id="setBio" name="bio" maxlength="300">${h(p.bio)}</textarea></div>
          <p class="form-error" role="alert"></p>
        </div>
        <div class="form-actions"><button type="button" class="button button-danger" data-action="logout">${icon("logout")}Chiqish</button>
          <button type="submit" class="button button-primary">${icon("check")}Saqlash</button></div>
      </form>
      <div class="settings-side">
        <section class="panel"><div class="panel-heading"><h2>Qulayliklar</h2></div>
          <div class="field" style="margin-bottom:8px"><label for="defaultView">Boshlang‘ich ko‘rinish</label><select id="defaultView"><option value="grid" ${state.settings.defaultView === "grid" ? "selected" : ""}>Kartalar</option><option value="list" ${state.settings.defaultView === "list" ? "selected" : ""}>Ro‘yxat</option></select></div>
          <label class="setting-toggle"><span><strong>Faqat o‘z universitetim</strong><small>Avval o‘z universitetingiz tadbirlari ko‘rinadi.</small></span><input type="checkbox" id="ownUniversity" ${state.settings.ownUniversity ? "checked" : ""} role="switch"><span class="toggle-track" aria-hidden="true"></span></label>
          <label class="setting-toggle"><span><strong>Animatsiyalarni kamaytirish</strong><small>O‘tish effektlarini o‘chirish.</small></span><input type="checkbox" id="reducedMotion" ${state.settings.reducedMotion ? "checked" : ""} role="switch"><span class="toggle-track" aria-hidden="true"></span></label>
        </section>
        <form id="changePasswordForm" class="panel"><div class="panel-heading"><h2>Parolni o‘zgartirish</h2></div>
          <div class="dialog-form">
            <div class="field"><label for="curPass">Joriy parol *</label><input id="curPass" name="currentPassword" type="password" required></div>
            <div class="field"><label for="newPass">Yangi parol (min 6 belgi) *</label><input id="newPass" name="newPassword" type="password" required minlength="6"></div>
            <p class="form-error" role="alert"></p>
          </div>
          <div class="form-actions"><button type="submit" class="button button-light">Parolni yangilash</button></div>
        </form>
        <form id="apiServerForm" class="panel"><div class="panel-heading"><h2>Backend API Serveri</h2><span class="status-badge ${useStaticApi ? "pending" : ""}">${useStaticApi ? "Oflayn rejim" : "Jonli server"}</span></div>
          <p class="panel-description" style="margin-bottom:12px">Umumiy universitet serveriga (Render / VPS / LAN) ulash uchun API manzilini kiriting. Bo‘sh qoldirsangiz oflayn/avtomatik rejim ishlaydi.</p>
          <div class="dialog-form">
            <div class="field"><label for="apiBaseInput">Server manzili (URL)</label><input id="apiBaseInput" name="apiBase" type="url" value="${h(apiBase)}" placeholder="https://renesans-tadbirlar.onrender.com"></div>
            <p class="form-error" role="alert"></p>
          </div>
          <div class="form-actions">
            ${apiBase ? `<button type="button" class="button button-light" data-action="reset-api-base">Uzish</button>` : ""}
            <button type="submit" class="button button-primary">Ulash va tekshirish</button>
          </div>
        </form>
      </div>
    </div>`;
}

function renderAuthPrompt(title, desc) {
  main.innerHTML = pageHeading(title, desc) + `<section class="panel" style="max-width:560px;margin:20px auto;text-align:center;padding:34px 24px">
    ${icon("user")}<h2 style="margin:12px 0 8px">Tizimga kiring</h2>
    <p class="panel-description">Ushbu bo‘limdan foydalanish uchun universitet hisobingizga kiring yoki yangi hisob oching.</p>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px">
      <button type="button" class="button button-primary" data-action="open-auth">Hisobga kirish</button>
      <button type="button" class="button button-light" data-action="open-register">Ro‘yxatdan o‘tish</button>
    </div></section>`;
}

function showAuthModal(tab = "login") {
  showDialog(modalHead(tab === "login" ? "Universitet hisobiga kirish" : "Yangi hisob ochish", "Renesans AI Tadbirlar platformasi") + `
    <div class="dialog-body">
      <div class="review-tabs" style="margin-top:-4px">
        <button type="button" class="review-tab ${tab === "login" ? "selected" : ""}" data-action="auth-tab" data-tab="login">Kirish</button>
        <button type="button" class="review-tab ${tab === "register" ? "selected" : ""}" data-action="auth-tab" data-tab="register">Ro‘yxatdan o‘tish</button>
      </div>
      ${tab === "login" ? `<form id="loginForm" class="dialog-form">
        <div class="field"><label for="loginId">Login yoki Universitet ID *</label><input id="loginId" name="login" required autocomplete="username" placeholder="Masalan: ST-2026-001 yoki login" autofocus></div>
        <div class="field"><label for="loginPass">Parol *</label><input id="loginPass" name="password" type="password" required autocomplete="current-password"></div>
        <p class="form-error" role="alert"></p>
        <button type="submit" class="button button-primary button-full">Kirish</button>
      </form>` : `<form id="registerForm" class="dialog-form">
        <div class="form-grid">
          <div class="field field-full"><label for="regName">Ism va familiya *</label><input id="regName" name="name" required minlength="3" maxlength="80" autofocus></div>
          <div class="field"><label for="regLogin">Login (lotin) *</label><input id="regLogin" name="login" required pattern="[a-zA-Z0-9._-]{3,32}" placeholder="davron_2026"></div>
          <div class="field"><label for="regPass">Parol (min 6) *</label><input id="regPass" name="password" type="password" required minlength="6"></div>
          <div class="field"><label for="regGroup">Guruh / kafedra *</label><input id="regGroup" name="group" required maxlength="60" placeholder="KI-24"></div>
          <div class="field"><label for="regRoleReq">Qo‘shimcha rol so‘rovi</label>
            <select id="regRoleReq" name="requestedRole"><option value="">Talaba (darhol faol)</option><option value="tutor">Tyutor (mas’ul tasdiqlaydi)</option><option value="organizer">Tashkilotchi (mas’ul tasdiqlaydi)</option></select></div>
          <div class="field field-full"><label for="regUniv">Universitet *</label><select id="regUniv" name="university">${universityOptions()}</select></div>
        </div>
        <p class="form-error" role="alert"></p>
        <button type="submit" class="button button-primary button-full">Ro‘yxatdan o‘tish</button>
      </form>`}
    </div>`);
}

function showProfileModal() {
  if (!state.authenticated) return showAuthModal();
  const p = state.profile;
  showDialog(modalHead("Mening hisobim", `${ROLE_NAMES[p.role]} · ${p.id}`) + `<div class="dialog-body">
    <div class="info-banner">${icon("user")}<span><strong>${h(p.name)}</strong><br>${h(p.group)} · ${h(p.university)}<br>${p.faceEnrolled ? "🤖 AI Yuz Etaloni faol" : "AI Yuz Etaloni sozlanmagan"}</span></div>
    <div class="dialog-footer split"><a href="#gallery" class="button button-ghost" data-action="close">${icon("camera")}Rasmlar</a>
      <button type="button" class="button button-danger" data-action="logout">${icon("logout")}Chiqish</button></div>
  </div>`);
}

async function showNotificationsModal() {
  if (!state.authenticated) return showAuthModal();
  const list = state.notifications;
  showDialog(modalHead("Bildirishnomalar", "AI yuz topilmalari, tadbirlar va NB hujjatlar bo‘yicha jonli xabarlar.") + `<div class="dialog-body">
    ${list.length ? list.map(n => `<div class="notification-item ${n.isRead ? "" : "unread"}">
      ${icon(n.kind === "success" ? "check-circle" : n.kind === "warning" ? "alert" : "bell")}
      <div><strong>${h(n.title)}</strong><p style="margin-top:2px">${h(n.body)}</p><small>${formatDateTime(n.createdAt)}</small></div>
    </div>`).join("") : `<p class="panel-description">Hozircha yangi bildirishnoma yo‘q.</p>`}
    <div class="dialog-footer"><button type="button" class="button button-primary" data-action="close">Yopish</button></div>
  </div>`);
  if (list.some(n => !n.isRead)) api("/api/notifications/read", { body: {} }).then(() => refreshState()).catch(() => {});
}

function showAboutModal() {
  showDialog(modalHead("Renesans AI Tadbirlar 2.0", "AI yuz tanish, shaxsiy shtrix-kodli NB va yillik ijtimoiy faollik platformasi.") + `<div class="dialog-body">
    <ul class="about-list">
      <li>${icon("camera")}<span><strong>AI Yuz Tanish & “Siz tushib qolgan rasmlar”:</strong> Telefoningizda rasmingiz bo‘lmasa ham, boshqalar yuklagan guruh rasmlaridan AI sizni 128-D neyrotarmoq orqali topib, tasdiqlash uchun ko‘rsatadi!</span></li>
      <li>${icon("trophy")}<span><strong>Yillik Ijtimoiy Faollik Portfeli:</strong> Yil davomida tadbirlardagi tasdiqlangan rasmlaringiz va qatnashuvlaringiz to‘planib, rasmiy PDF hisobot yaratiladi.</span></li>
      <li>${icon("shield")}<span><strong>Shaxsiy Shtrix-Kodli NB Hujjati:</strong> Har bir talaba IDsiga biriktirilgan bir martalik Code-128 shtrix-kodli NB PDF — boshqa shaxs ishlata olmaydi!</span></li>
      <li>${icon("plus-square")}<span><strong>Tyutor Arizalari & Davomat Nazorati:</strong> Tyutorlar tadbir tashkil etishga ariza beradi va istalgan talaba tadbirga haqiqatan borgan-bormaganini tekshiradi.</span></li>
    </ul>
    <div class="dialog-footer split">
      <a class="button button-ghost" href="https://github.com/Muqimovdavronbek/renesans-tadbirlar/releases/latest" target="_blank" rel="noopener">${icon("download")}Android APK (v2.0.0)</a>
      <button type="button" class="button button-primary" data-action="close">Tushunarli ${icon("check")}</button>
    </div>
  </div>`);
}

/* =========================== AI CAMERA & SCANNER HELPERS =========================== */
async function startFaceEnrollCamera() {
  const video = $("#faceEnrollVideo");
  const startBtn = $("#startFaceCamBtn");
  const snapBtn = $("#snapFaceCamBtn");
  try {
    activeCameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } } });
    video.srcObject = activeCameraStream;
    video.hidden = false;
    await video.play();
    startBtn.hidden = true;
    snapBtn.hidden = false;
  } catch {
    toast("Kameraga ruxsat berilmadi. Qurilmadan portret rasm yuklang.", "error");
  }
}

async function enrollFaceBlob(file, progressEl, errEl) {
  progressEl.textContent = "AI neyrotarmoq ishga tushmoqda...";
  const result = await window.RenesansAI.detectFaces(file, msg => { progressEl.textContent = msg; });
  if (result.faces.length === 0) {
    throw new Error("Rasmda yuz aniqlanmadi! Iltimos, yuzingiz yorug‘ va aniq ko‘ringan rasm tanlang.");
  }
  if (result.faces.length > 1) {
    throw new Error(`Rasmda ${result.faces.length} ta yuz aniqlandi. Etalon uchun faqat o‘zingiz tushgan (1 kishilik) rasm yuklang.`);
  }
  progressEl.textContent = "Yuz etaloni serverga saqlanmoqda va barcha tadbir galereyalari tekshirilmoqda...";
  const fd = new FormData();
  fd.append("photo", file);
  fd.append("descriptor", JSON.stringify(result.faces[0].descriptor));
  const res = await api("/api/face/enroll", { body: fd });
  closeDialog();
  await refreshState();
  toast(res.matchedCount > 0
    ? `AI Yuz etaloni saqlandi! AI sizni ${res.matchedCount} ta tadbir rasmida topdi!`
    : "AI Yuz etaloni muvaffaqiyatli saqlandi!");
}

async function startQrCamera(eventId) {
  const video = $("#scannerVideo");
  const btn = $("#startCamBtn");
  if (!video || !("BarcodeDetector" in window)) return toast("Brauzer kamera QR skanerini qo‘llab-quvvatlamaydi.", "error");
  try {
    activeCameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    video.srcObject = activeCameraStream;
    video.hidden = false;
    await video.play();
    btn.hidden = true;
    const detector = new BarcodeDetector({ formats: ["qr_code", "code_128"] });
    let lastCode = "";
    activeScannerTimer = setInterval(async () => {
      if (!video.isConnected || video.readyState < 2) return;
      try {
        const codes = await detector.detect(video);
        if (codes.length && codes[0].rawValue && codes[0].rawValue !== lastCode) {
          lastCode = codes[0].rawValue;
          const input = $("#checkinCode");
          if (input) { input.value = lastCode; $("#checkinForm")?.requestSubmit(); }
        }
      } catch {}
    }, 500);
  } catch {
    toast("Kameraga ruxsat berilmadi.", "error");
  }
}

/* =========================== CLICK & SUBMIT DELEGATION =========================== */
document.addEventListener("click", async e => {
  if (e.target.closest(".sidebar a[href^='#']")) closeMobileMenu();
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action, id = btn.dataset.id;

  try {
    switch (action) {
      case "close": closeDialog(); break;
      case "open-auth": showAuthModal("login"); break;
      case "open-register": showAuthModal("register"); break;
      case "open-create-user": showCreateUserModal(); break;
      case "auth-tab": showAuthModal(btn.dataset.tab); break;
      case "logout":
        await api("/api/auth/logout", { body: {} });
        setStoredToken("");
        closeDialog();
        await refreshState(true);
        toast("Hisobdan chiqdingiz.");
        break;
      case "reset-api-base":
        try { localStorage.removeItem("renesans_api_base"); } catch {}
        setStoredToken("");
        apiBase = "";
        useStaticApi = Boolean(window.RenesansStaticAPI?.shouldUseStaticMode?.());
        await refreshState(true);
        toast("Standart/oflayn rejimga qaytildi.");
        break;
      case "profile": showProfileModal(); break;
      case "about": showAboutModal(); break;
      case "notifications": showNotificationsModal(); break;
      case "detail": showEventDetail(id); break;
      case "join": showJoinModal(id); break;
      case "ticket": showTicket(id); break;
      case "print-ticket": case "print-portfolio": window.print(); break;
      case "cancel-registration": showCancelConfirm(id); break;
      case "confirm-cancel": {
        const r = await api(`/api/events/${encodeURIComponent(id)}/cancel`, { body: {} });
        closeDialog(); await refreshState();
        toast(r.promoted ? "Bekor qilindi. Kutish ro‘yxatidagi talabaga joy ochildi!" : "Ishtirok bekor qilindi.");
        break;
      }
      case "leave-waitlist":
        await api(`/api/events/${encodeURIComponent(id)}/waitlist-leave`, { body: {} });
        closeDialog(); await refreshState(); toast("Kutish ro‘yxatidan chiqdingiz."); break;
      case "request-doc":
        await api(`/api/events/${encodeURIComponent(id)}/request-doc`, { body: {} });
        await refreshState(); toast("NB so‘rovi qayd etildi."); break;
      case "bookmark": {
        if (!state.authenticated) return showAuthModal();
        const r = await api(`/api/events/${encodeURIComponent(id)}/bookmark`, { body: {} });
        await refreshState(); toast(r.saved ? "Tadbir saqlandi." : "Saqlanganlardan olindi."); break;
      }
      case "copy-link":
        await navigator.clipboard?.writeText(btn.dataset.url || location.href);
        toast("Havola nusxalandi!"); break;
      case "edit-event": showEditEventModal(id); break;
      case "delete-event":
        if (!confirm("Ushbu tadbirni o‘chirishga ishonchingiz komilmi?")) return;
        await api(`/api/events/${encodeURIComponent(id)}`, { method: "DELETE" });
        closeDialog(); await refreshState(); toast("Tadbir o‘chirildi."); break;
      case "participants": showParticipantsModal(id); break;
      case "checkin-modal": showCheckinModal(id); break;
      case "start-camera": startQrCamera(id); break;
      case "announce-modal": showAnnounceModal(id); break;
      case "toggle-attendance":
        await api(`/api/events/${encodeURIComponent(id)}/attendance`, { body: { registrationId: btn.dataset.reg, present: btn.dataset.present === "true" } });
        await refreshState(); await showParticipantsModal(id);
        toast(btn.dataset.present === "true" ? "Qatnashuv tasdiqlandi (+20 ball)." : "Tasdiq bekor qilindi."); break;
      case "export-csv": {
        const { registrations } = await api(`/api/events/${encodeURIComponent(id)}/roster`);
        const esc = v => `"${String(v ?? "").replace(/^[=+@\t\r-]/, "’$&").replace(/"/g, '""')}"`;
        const rows = [["Ism", "ID", "Guruh", "Universitet", "Chipta", "Borgan", "AI Tasdiq", "NB So‘rovi"],
          ...registrations.map(r => [r.name, r.studentId, r.group, r.university, r.code, r.attended ? "Ha" : "Yo‘q", r.aiVerified ? `Ha (${r.aiConfidence}%)` : "Yo‘q", r.needsDocument ? "Ha" : "Yo‘q"])];
        saveBlob(new Blob(["\uFEFF" + rows.map(row => row.map(esc).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }), `ishtirokchilar-${id}.csv`);
        break;
      }
      case "decision": showDecisionModal(id, btn.dataset.decision); break;
      case "upload-order": showUploadOrderModal(id); break;
      case "download-ics": saveBlob(await api(`/api/events/${encodeURIComponent(id)}/ics`, { binary: true }), `renesans-${id}.ics`); break;
      case "download-order": saveBlob(await api(`/api/events/${encodeURIComponent(id)}/order`, { binary: true }), `universitet-buyrugi-${id}.pdf`); break;
      case "download-certificate": saveBlob(await api(`/api/events/${encodeURIComponent(id)}/certificate`, { binary: true }), `NB-shaxsiy-${id}.pdf`); toast("Shaxsiy shtrix-kodli NB PDF yuklab olindi!"); break;
      case "download-portfolio-pdf":
        saveBlob(await api(`/api/portfolio/pdf?year=${encodeURIComponent(btn.dataset.year || tashkentTodayStr().slice(0, 4))}`, { binary: true }), `Ijtimoiy-Faollik-${btn.dataset.year || "2026"}.pdf`);
        toast("Yillik ijtimoiy faollik portfeli PDF yuklab olindi!"); break;
      case "verify-nb": showVerifyNbModal(); break;
      case "redeem-nb":
        await api("/api/redeem", { body: { code: btn.dataset.code, studentId: btn.dataset.student } });
        closeDialog(); await refreshState(); toast("NB hujjati 1 marta qabul qilindi va yopildi!"); break;
      case "add-evidence": showEvidenceModal(); break;
      case "delete-evidence":
        await api(`/api/evidence/${encodeURIComponent(id)}`, { method: "DELETE" });
        await refreshState(); toast("Hisobot o‘chirildi."); break;

      /* AI Face Recognition Actions */
      case "ai-quick-ask": await sendAiChatMessage(btn.dataset.q || ""); break;
      case "clear-ai-chat":
        aiChatHistory = [{ role: "model", text: "Suhbat tozalandi. Yangi savolingizni bering!" }];
        renderAiAssistant(); break;
      case "clear-gemini-key":
        setStoredGeminiKey("");
        renderAiAssistant(); toast("Shaxsiy Gemini kaliti o‘chirildi."); break;
      case "ai-draft-event": {
        const titleEl = $("#eventTitle");
        const catEl = $("#eventCategory");
        const univEl = $("#eventUniversity");
        const descEl = $("#eventDescription");
        const grpEl = $("#targetGroups");
        const title = titleEl?.value?.trim() || "";
        if (title.length < 3) { toast("Avval tadbir nomini kiriting (kamida 3 belgi).", "error"); titleEl?.focus(); break; }
        btn.disabled = true;
        const oldHtml = btn.innerHTML;
        btn.textContent = "AI yozmoqda...";
        try {
          let drafted;
          if (!useStaticApi && state.aiConfigured) {
            drafted = await api("/api/ai/draft-event", { body: { title, category: catEl?.value || "tech", university: univEl?.value || "" } });
          } else if (getStoredGeminiKey()) {
            const p = `Universitet tadbiri uchun o'zbek (lotin) tilida 2 paragraf professional tavsif yoz (220-450 belgi). Tadbir: "${title}". Yo'nalish: ${catEl?.value || "tech"}. Faqat tavsif matnini qaytar.`;
            const r = await callDirectGemini(p);
            drafted = { description: r.reply, targetGroups: "" };
          } else {
            throw new Error("AI tavsif yozish uchun jonli AI API yoki AI Yordamchi bo‘limida Gemini kaliti ulangan bo‘lishi kerak.");
          }
          if (descEl && drafted.description) descEl.value = drafted.description;
          if (grpEl && !grpEl.value && drafted.targetGroups) grpEl.value = drafted.targetGroups;
          toast("Gemini AI tadbir tavsifini yozib berdi!");
        } finally {
          btn.disabled = false;
          btn.innerHTML = oldHtml;
        }
        break;
      }
      case "open-face-enroll": showFaceEnrollModal(); break;
      case "start-face-camera": startFaceEnrollCamera(); break;
      case "snap-face-camera": {
        const video = $("#faceEnrollVideo");
        const prog = $("#faceEnrollProgress");
        const errEl = $("#faceEnrollForm .form-error");
        btn.disabled = true;
        if (errEl) errEl.textContent = "";
        try {
          const file = await window.RenesansAI.captureVideoFrame(video);
          await enrollFaceBlob(file, prog, errEl);
        } catch (err) {
          if (prog) prog.textContent = "";
          if (errEl) errEl.textContent = err.message;
        } finally { btn.disabled = false; }
        break;
      }
      case "face-rescan": {
        const res = await api("/api/face/rescan", { body: {} });
        await refreshState();
        toast(res.matchedCount > 0 ? `AI sizni ${res.matchedCount} ta yangi rasmda topdi!` : "Barcha galereya tekshirildi — yangi moslik topilmadi.");
        break;
      }
      case "face-delete":
        if (!confirm("AI yuz etaloningizni o‘chirishga ishonchingiz komilmi?")) return;
        await api("/api/face/enroll", { method: "DELETE" });
        await refreshState(); toast("AI yuz etaloni o‘chirildi."); break;
      case "open-gallery-upload": showGalleryUploadModal(id || ""); break;
      case "confirm-face-match":
        await api(`/api/face/matches/${encodeURIComponent(id)}/confirm`, { body: {} });
        await refreshState();
        toast("Tasdiqlandi! Rasm ijtimoiy faollik portfelingizga qo‘shildi (+20 ball)!"); break;
      case "reject-face-match":
        await api(`/api/face/matches/${encodeURIComponent(id)}/reject`, { body: {} });
        await refreshState(); toast("Rasm ro‘yxatdan olib tashlandi."); break;
      case "delete-gallery-photo":
        await api(`/api/photos/${encodeURIComponent(id)}`, { method: "DELETE" });
        await refreshState(); toast("Rasm galereyadan o‘chirildi."); break;
      case "search-attendance":
        attendanceQuery = $("#attendanceSearchInput")?.value || "";
        await loadAttendanceDossiers(); break;

      case "pick-star": {
        const val = Number(btn.dataset.star);
        if ($("#ratingValue")) $("#ratingValue").value = val;
        document.querySelectorAll("#starPicker .star-btn").forEach(s => s.classList.toggle("active", Number(s.dataset.star) <= val));
        break;
      }
      case "browse-events": $("#eventsHeading")?.scrollIntoView({ block: "start", behavior: "smooth" }); break;
      case "toggle-theme": {
        const next = resolvedTheme() === "dark" ? "light" : "dark";
        state.settings.theme = next; applyPreferences();
        if (state.authenticated) await api("/api/profile", { method: "PATCH", body: { settings: { theme: next } } });
        toast(next === "dark" ? "Qora rejim yoqildi." : "Oq rejim yoqildi."); break;
      }
      case "review-tab": reviewTab = btn.dataset.tab; renderReview(); break;
      case "category":
        filters.category = btn.dataset.category; filters.limit = 9;
        document.querySelectorAll(".category-tab").forEach(t => { const s = t.dataset.category === filters.category; t.classList.toggle("selected", s); t.setAttribute("aria-pressed", String(s)); });
        renderEventResults(); break;
      case "view":
        filters.view = btn.dataset.view;
        document.querySelectorAll("[data-action=view]").forEach(t => { const s = t.dataset.view === filters.view; t.classList.toggle("selected", s); t.setAttribute("aria-pressed", String(s)); });
        renderEventResults(); break;
      case "clear-filters": filters = { search: "", university: "all", scope: "all", category: "all", status: "all", sort: "date", view: filters.view, limit: 9 }; renderEvents(); break;
      case "load-more": filters.limit += 9; renderEventResults(); break;
      case "calendar-prev": calendarYearMonth.m--; if (calendarYearMonth.m < 1) { calendarYearMonth.m = 12; calendarYearMonth.y--; } renderCalendar(); break;
      case "calendar-next": calendarYearMonth.m++; if (calendarYearMonth.m > 12) { calendarYearMonth.m = 1; calendarYearMonth.y++; } renderCalendar(); break;
      case "calendar-today": { const { y, m } = parseYmd(tashkentTodayStr()); calendarYearMonth = { y, m }; renderCalendar(); break; }
      case "calendar-day": showCalendarDay(btn.dataset.date); break;
    }
  } catch (err) { toast(err.message, "error"); }
});

document.addEventListener("submit", async e => {
  const form = e.target;
  if (!form.id) return;
  e.preventDefault();
  if (!form.reportValidity()) return;

  const submitBtn = form.querySelector('[type="submit"]');
  const errBox = form.querySelector(".form-error");
  if (errBox) errBox.textContent = "";
  if (submitBtn) submitBtn.disabled = true;

  try {
    const fd = new FormData(form);
    const obj = Object.fromEntries(fd.entries());
    const id = form.dataset.id;

    if (form.id === "faceEnrollForm") {
      const file = fd.get("photo");
      const prog = $("#faceEnrollProgress");
      await enrollFaceBlob(file, prog, errBox);
    } else if (form.id === "galleryUploadForm") {
      const eventId = obj.eventId;
      const caption = obj.caption || "";
      const fileInput = $("#galFiles");
      const files = Array.from(fileInput?.files || []);
      const prog = $("#galleryAiProgress");
      let totalFaces = 0;
      const matchedNames = new Set();

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        prog.textContent = `Rasm ${i + 1}/${files.length}: AI yuzlarni aniqlamoqda...`;
        const det = await window.RenesansAI.detectFaces(f, m => { prog.textContent = `Rasm ${i + 1}/${files.length}: ${m}`; });
        prog.textContent = `Rasm ${i + 1}/${files.length}: ${det.faces.length} ta yuz topildi — serverga yuklanmoqda...`;
        const uploadFd = new FormData();
        uploadFd.append("photo", f);
        uploadFd.append("caption", caption);
        uploadFd.append("faces", JSON.stringify(det.faces));
        const res = await api(`/api/events/${encodeURIComponent(eventId)}/photos`, { body: uploadFd });
        totalFaces += res.facesCount;
        for (const m of res.matchedUsers || []) matchedNames.add(m.userName);
      }
      closeDialog();
      await refreshState();
      toast(matchedNames.size
        ? `${files.length} ta rasm yuklandi (${totalFaces} yuz)! AI topgan talabalar: ${[...matchedNames].join(", ")}`
        : `${files.length} ta rasm yuklandi (${totalFaces} ta yuz indekslandi).`);
    } else if (form.id === "evidenceForm") {
      const evId = obj.eventId;
      const file = fd.get("file");
      const prog = $("#evidenceAiProgress");
      if (file && file.type.startsWith("image/")) {
        try {
          const det = await window.RenesansAI.detectFaces(file, m => { prog.textContent = m; });
          fd.set("faces", JSON.stringify(det.faces));
        } catch {}
      }
      fd.set("shareToGallery", String(fd.has("shareToGallery")));
      const res = await api(`/api/events/${encodeURIComponent(evId)}/report`, { body: fd });
      closeDialog();
      await refreshState();
      toast(res.aiVerified
        ? `🤖 AI yuzingizni tasdiqladi (${res.aiConfidence}%)! Portfelga qo‘shildi (+20 ball)!`
        : "Hisobot portfelga saqlandi (+15 ball).");
    } else if (form.id === "loginForm") {
      const res = await api("/api/auth/login", { body: obj });
      if (res.token) setStoredToken(res.token);
      closeDialog(); await refreshState(true); toast("Xush kelibsiz!");
    } else if (form.id === "registerForm") {
      const res = await api("/api/auth/register", { body: obj });
      if (res.token) setStoredToken(res.token);
      closeDialog(); await refreshState(true); toast("Hisobingiz yaratildi!");
    } else if (form.id === "joinForm") {
      const res = await api(`/api/events/${encodeURIComponent(id)}/join`, { body: { needsDocument: fd.has("needsDocument"), teamName: obj.teamName || "", teamMembers: obj.teamMembers || "" } });
      closeDialog(); await refreshState();
      if (res.waitlisted) toast(`Kutish ro‘yxatida #${res.position}-navbatdasiz!`);
      else { toast("Ro‘yxatdan o‘tdingiz! QR chipta tayyor."); showTicket(id); }
    } else if (form.id === "createForm") {
      fd.set("orderNeeded", String(fd.has("orderNeeded"))); fd.set("teamEnabled", String(fd.has("teamEnabled")));
      const res = await api("/api/events", { body: fd }); await refreshState();
      toast(res.status === "approved" ? "Tadbir e’lon qilindi!" : "Tyutor/tadbir arizasi mas’ulga yuborildi!");
      location.hash = res.status === "approved" ? "manage" : "registrations";
    } else if (form.id === "editEventForm") {
      fd.set("orderNeeded", String(fd.has("orderNeeded"))); fd.set("teamEnabled", String(fd.has("teamEnabled")));
      await api(`/api/events/${encodeURIComponent(id)}`, { method: "PUT", body: fd });
      closeDialog(); await refreshState(); toast("Tadbir yangilandi!");
    } else if (form.id === "decisionForm") {
      await api(`/api/events/${encodeURIComponent(id)}/decision`, { body: { decision: form.dataset.decision, note: obj.note || "" } });
      closeDialog(); await refreshState(); toast(form.dataset.decision === "approved" ? "Ariza tasdiqlandi!" : "Ariza rad etildi.");
    } else if (form.id === "orderForm") {
      await api(`/api/events/${encodeURIComponent(id)}/order`, { body: fd });
      closeDialog(); await refreshState(); toast("Universitet NB buyrug‘i PDF yuklandi!");
    } else if (form.id === "checkinForm") {
      const res = await api(`/api/events/${encodeURIComponent(id)}/checkin`, { body: { ticket: obj.ticket } });
      await refreshState();
      const fb = $("#checkinFeedback");
      if (fb) { fb.className = "checkin-result info-banner success"; fb.innerHTML = `${icon("check-circle")}<span><strong>${h(res.participant.name)}</strong> (${h(res.participant.studentId)}) — Tadbirga kelgani tasdiqlandi!</span>`; }
      form.reset(); $("#checkinCode")?.focus(); toast(`${res.participant.name} tasdiqlandi!`);
    } else if (form.id === "announceForm") {
      const res = await api(`/api/events/${encodeURIComponent(id)}/announcements`, { body: obj });
      closeDialog(); await refreshState(); toast(`E’lon yuborildi (${res.notified} kishiga).`);
    } else if (form.id === "commentForm") {
      await api(`/api/events/${encodeURIComponent(id)}/comments`, { body: { body: obj.body } });
      await refreshState(); showEventDetail(id); toast("Savolingiz qo‘shildi.");
    } else if (form.id === "reviewForm") {
      await api(`/api/events/${encodeURIComponent(id)}/reviews`, { body: { rating: Number(obj.rating), comment: obj.comment || "" } });
      await refreshState(); showEventDetail(id); toast("Bahoyingiz saqlandi (+5 ball)!");
    } else if (form.id === "verifyNbForm") {
      const found = await api("/api/verify", { body: obj });
      showDialog(modalHead(found.usedAt ? "Diqqat: Hujjat avval qabul qilingan!" : "Shtrix-kod va Talaba IDsi mos ✓", found.title) + `<div class="dialog-body">
        <div class="info-banner ${found.usedAt ? "warning" : "success"}">${icon(found.usedAt ? "alert" : "check-circle")}
          <span><strong>${h(found.name)}</strong> · ${h(found.studentId)} · ${h(found.group)}<br>
          ${dateText(found.date, true)} · ${h(found.time)} – ${h(found.endTime)}<br>
          Buyruq: <strong>№ ${h(found.number)}</strong> · ${found.aiVerified ? `🤖 AI Yuz Tasdiqlagan (${found.aiConfidence}%)` : "QR Check-in tasdiqlagan"}
          ${found.usedAt ? `<br>Qabul qilingan: ${formatDateTime(found.usedAt)}` : ""}</span>
        </div>
        <div class="dialog-footer"><button type="button" class="button button-light" data-action="close">Yopish</button>
          ${found.usedAt ? "" : `<button type="button" class="button button-primary" data-action="redeem-nb" data-code="${h(obj.code)}" data-student="${h(obj.studentId)}">${icon("check")}Bir marta qabul qilish</button>`}
        </div></div>`);
    } else if (form.id === "settingsProfileForm") {
      await api("/api/profile", { method: "PATCH", body: obj }); await refreshState(); toast("Profil saqlandi!");
    } else if (form.id === "changePasswordForm") {
      await api("/api/auth/change-password", { body: obj }); form.reset(); toast("Parolingiz muvaffaqiyatli yangilandi!");
    } else if (form.id === "adminCreateUserForm") {
      const res = await api("/api/admin/users", { body: obj });
      closeDialog();
      if (reviewTab === "users") await loadAdminUsers();
      toast(`Yangi hisob yaratildi (${res.id})!`);
    } else if (form.id === "localGeminiKeyForm") {
      const k = String(obj.geminiKey || "").trim();
      if (k.length < 20) throw new Error("Gemini API kaliti noto‘g‘ri ko‘rinmoqda.");
      setStoredGeminiKey(k);
      renderAiAssistant();
      toast("Gemini AI kaliti ulandi!");
    } else if (form.id === "aiChatForm") {
      const msg = String(obj.message || "").trim();
      form.reset();
      await sendAiChatMessage(msg);
    } else if (form.id === "apiServerForm") {
      const rawUrl = String(obj.apiBase || "").trim().replace(/\/+$/, "");
      if (!rawUrl) {
        try { localStorage.removeItem("renesans_api_base"); } catch {}
        setStoredToken("");
        apiBase = "";
        useStaticApi = Boolean(window.RenesansStaticAPI?.shouldUseStaticMode?.());
        await refreshState(true);
        toast("Standart rejimga o‘tildi.");
      } else {
        const healthRes = await fetch(rawUrl + "/api/health", { cache: "no-store" });
        if (!healthRes.ok) throw new Error("Server /api/health javob bermadi.");
        try { localStorage.setItem("renesans_api_base", rawUrl); } catch {}
        setStoredToken("");
        apiBase = rawUrl;
        useStaticApi = false;
        await refreshState(true);
        toast("Jonli Backend API serveriga muvaffaqiyatli ulandi!");
      }
    }
  } catch (err) {
    const p1 = $("#faceEnrollProgress"), p2 = $("#galleryAiProgress"), p3 = $("#evidenceAiProgress");
    if (p1) p1.textContent = ""; if (p2) p2.textContent = ""; if (p3) p3.textContent = "";
    if (errBox?.isConnected) errBox.textContent = err.message;
    else toast(err.message, "error");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

document.addEventListener("input", e => {
  if (e.target.id === "eventSearch") { filters.search = e.target.value; filters.limit = 9; renderEventResults(); }
  if (e.target.id === "attendanceSearchInput") { attendanceQuery = e.target.value; }
});

document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.id === "attendanceSearchInput") {
    e.preventDefault();
    attendanceQuery = e.target.value;
    loadAttendanceDossiers();
  }
  if (e.key === "Escape") closeMobileMenu();
});

document.addEventListener("change", async e => {
  const t = e.target;
  try {
    if (t.dataset.action === "change-user-role") {
      await api(`/api/admin/users/${encodeURIComponent(t.dataset.userId)}/role`, { method: "PATCH", body: { role: t.value } });
      await loadAdminUsers();
      toast("Foydalanuvchi roli yangilandi!");
    } else if (t.id === "universityFilter") { filters.university = t.value; filters.limit = 9; renderEventResults(); }
    else if (t.id === "scopeFilter") { filters.scope = t.value; filters.limit = 9; renderEventResults(); }
    else if (t.id === "statusFilter") { filters.status = t.value; filters.limit = 9; renderEventResults(); }
    else if (t.id === "sortFilter") { filters.sort = t.value; filters.limit = 9; renderEventResults(); }
    else if (t.id === "galleryEventFilter") { galleryFilterEventId = t.value; renderAiPhotos(); }
    else if (t.id === "portfolioYear") { portfolioYear = t.value; renderPortfolio(); }
    else if (t.name === "theme") { state.settings.theme = t.value; applyPreferences(); if (state.authenticated) await api("/api/profile", { method: "PATCH", body: { settings: { theme: t.value } } }); }
    else if (t.id === "defaultView") { state.settings.defaultView = t.value; filters.view = t.value; if (state.authenticated) await api("/api/profile", { method: "PATCH", body: { settings: { defaultView: t.value } } }); }
    else if (t.id === "ownUniversity") { state.settings.ownUniversity = t.checked; filters.university = t.checked && state.profile ? state.profile.university : "all"; if (state.authenticated) await api("/api/profile", { method: "PATCH", body: { settings: { ownUniversity: t.checked } } }); }
    else if (t.id === "reducedMotion") { state.settings.reducedMotion = t.checked; applyPreferences(); if (state.authenticated) await api("/api/profile", { method: "PATCH", body: { settings: { reducedMotion: t.checked } } }); }
  } catch (err) { toast(err.message, "error"); }
});

if (!("closedBy" in HTMLDialogElement.prototype)) {
  const outside = (ev, el) => { const r = el.getBoundingClientRect(); return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom; };
  let pressedOutside = false;
  dialog.addEventListener("pointerdown", ev => { pressedOutside = outside(ev, dialog); });
  dialog.addEventListener("pointerup", ev => { if (pressedOutside && outside(ev, dialog)) dialog.close(); });
}
dialog.addEventListener("close", () => { stopCameras(); dialog.returnValue = ""; });

$("#mobileMenu").addEventListener("click", () => {
  const open = !$("#sidebar").classList.contains("open");
  $("#sidebar").classList.toggle("open", open);
  $("#mobileScrim").hidden = !open;
  $("#mobileMenu").setAttribute("aria-expanded", String(open));
});
$("#mobileScrim").addEventListener("click", closeMobileMenu);
window.addEventListener("hashchange", () => { closeDialog(); render(); window.scrollTo(0, 0); });
systemTheme?.addEventListener?.("change", () => { if (state.settings.theme === "system") applyPreferences(); });

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

(async function boot() {
  hydrateIcons();
  try {
    await refreshState(true);
    const qPart = location.hash.split("?")[1];
    if (qPart) {
      const evId = new URLSearchParams(qPart).get("event");
      if (evId && eventById(evId)) showEventDetail(evId);
    }
  } catch (err) {
    main.innerHTML = emptyState("Serverga ulanib bo‘lmadi", err.message, `<button type="button" class="button button-primary" onclick="location.reload()">Qayta yuklash</button>`);
  }
})();
