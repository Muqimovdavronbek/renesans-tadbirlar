"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {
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
} = require("./src/db");
const { parseRequestBody, detectFileSignature } = require("./src/multipart");
const { generateCertificatePdf, generateAnnualPortfolioPdf } = require("./src/pdf");
const { buildOpenApiSpec } = require("./src/openapi");
const {
  MATCH_THRESHOLD,
  parseDescriptor,
  euclideanDistance,
  distanceToConfidence,
  findBestUserMatch,
  sanitizeBox
} = require("./src/face");

const PORT = Number(process.env.PORT || 3080);
const HOST = process.env.HOST || "0.0.0.0";
const PUBLIC_DIR = path.join(__dirname, "public");
const SESSION_TTL_MS = 7 * 24 * 3600 * 1000;

const db = initDb();

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".bin": "application/octet-stream",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ico": "image/x-icon"
};

const VALID_CATEGORIES = new Set(["science", "tech", "culture", "sport", "volunteer"]);

const CONFIGURED_ORIGINS = String(process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map(s => s.trim())
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (CONFIGURED_ORIGINS.includes("*")) return true;
  if (CONFIGURED_ORIGINS.includes(origin)) return true;
  if (origin === "https://muqimovdavronbek.github.io" || origin === "https://appassets.renesans.local") return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

function corsHeaders(req) {
  const origin = req.headers.origin;
  if (!isAllowedOrigin(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-CSRF-Token",
    "Access-Control-Expose-Headers": "Content-Disposition",
    "Vary": "Origin"
  };
}

function sendJson(res, status, data, headers = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...(res._corsHeaders || {}),
    ...headers
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
  const map = {};
  for (const pair of raw.split(";")) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    map[pair.slice(0, idx).trim()] = decodeURIComponent(pair.slice(idx + 1).trim());
  }
  return map;
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const csrf = crypto.randomBytes(24).toString("hex");
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db.prepare("INSERT INTO sessions (token, user_id, csrf, expires_at) VALUES (?, ?, ?, ?)").run(token, userId, csrf, expiresAt);
  return { token, csrf, expiresAt };
}

function getSession(req) {
  const authHeader = String(req.headers.authorization || "");
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const cookieToken = parseCookies(req).renesans_sid || "";
  const token = bearerToken || cookieToken;
  if (!token) return null;
  const row = db.prepare(`
    SELECT s.token, s.user_id, s.csrf, s.expires_at, u.*
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(token);
  if (!row || row.expires_at < Date.now()) {
    if (row) db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }
  row.authType = bearerToken ? "bearer" : "cookie";
  return row;
}

function sessionCookieHeader(token, maxAgeSec = Math.floor(SESSION_TTL_MS / 1000)) {
  return `renesans_sid=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

function normalizeSettings(raw) {
  let obj = raw;
  if (typeof raw === "string") {
    try { obj = JSON.parse(raw); } catch { obj = {}; }
  }
  return {
    theme: ["light", "dark", "system"].includes(obj?.theme) ? obj.theme : DEFAULT_SETTINGS.theme,
    defaultView: ["grid", "list"].includes(obj?.defaultView) ? obj.defaultView : DEFAULT_SETTINGS.defaultView,
    ownUniversity: obj?.ownUniversity === true,
    reducedMotion: obj?.reducedMotion === true
  };
}

function notify(userId, kind, title, body, link = "#events") {
  db.prepare(`
    INSERT INTO notifications (id, user_id, kind, title, body, link, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(uid("n"), userId, kind, title, body, link, new Date().toISOString());
}

function eventEnded(ev) {
  return new Date(`${ev.date}T${ev.end_time}:00+05:00`).getTime() <= Date.now();
}

function loadEnrolledUsers() {
  return db.prepare("SELECT id, name, face_descriptor_json FROM users WHERE face_descriptor_json != ''").all()
    .map(u => ({ id: u.id, name: u.name, descriptor: parseDescriptor(u.face_descriptor_json) }))
    .filter(u => u.descriptor !== null);
}

function rescanPhotosForUser(userId, userName, userDescriptor) {
  const faces = db.prepare(`
    SELECT pf.id, pf.photo_id, pf.event_id, pf.descriptor_json, pf.matched_user_id, pf.status, pf.confidence,
           e.title as event_title
    FROM photo_faces pf
    JOIN events e ON e.id = pf.event_id
    WHERE pf.status IN ('unmatched', 'ai_matched')
  `).all();

  let matchedCount = 0;
  const updateStmt = db.prepare("UPDATE photo_faces SET matched_user_id = ?, confidence = ?, status = 'ai_matched' WHERE id = ?");

  for (const f of faces) {
    // Skip if already confirmed by another user or already matched to this user
    if (f.matched_user_id === userId) continue;
    const desc = parseDescriptor(f.descriptor_json);
    if (!desc) continue;
    const dist = euclideanDistance(userDescriptor, desc);
    if (dist <= MATCH_THRESHOLD) {
      const conf = distanceToConfidence(dist);
      if (f.status === "unmatched" || conf > f.confidence) {
        updateStmt.run(userId, conf, f.id);
        matchedCount++;
      }
    }
  }

  if (matchedCount > 0) {
    notify(userId, "success", `Siz tushgan ${matchedCount} ta rasm topildi!`,
      "Boshqalar yuklagan tadbir rasmlari ichidan siz tushgan rasmlar aniqlandi. «Rasmlar → Siz tushgan rasmlar» bo‘limida tasdiqlab portfelga qo‘shing.",
      "#gallery");
  }
  return matchedCount;
}

function indexPhotoFaces(photoId, eventRow, rawFacesJson, uploaderId) {
  let facesArr = [];
  if (typeof rawFacesJson === "string" && rawFacesJson.trim()) {
    try { facesArr = JSON.parse(rawFacesJson); } catch { facesArr = []; }
  } else if (Array.isArray(rawFacesJson)) {
    facesArr = rawFacesJson;
  }
  if (!Array.isArray(facesArr)) facesArr = [];

  const enrolled = loadEnrolledUsers();
  const insertFace = db.prepare(`
    INSERT INTO photo_faces (id, photo_id, event_id, box_json, descriptor_json, matched_user_id, confidence, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = new Date().toISOString();
  const matchedUsers = [];
  const seenUsersInPhoto = new Set();
  let validFaces = 0;

  for (const item of facesArr.slice(0, 30)) {
    const desc = parseDescriptor(item?.descriptor);
    if (!desc) continue;
    validFaces++;
    const box = sanitizeBox(item.box);
    const best = findBestUserMatch(desc, enrolled);
    let matchedUserId = null;
    let confidence = 0;
    let status = "unmatched";

    if (best && !seenUsersInPhoto.has(best.userId)) {
      seenUsersInPhoto.add(best.userId);
      matchedUserId = best.userId;
      confidence = best.confidence;
      status = "ai_matched";
      matchedUsers.push({ userId: best.userId, userName: best.userName, confidence });
      if (best.userId !== uploaderId) {
        notify(best.userId, "success", `«${eventRow.title}» tadbirida siz tushgan rasm topildi!`,
          `Boshqa ishtirokchi yuklagan guruh rasmida siz aniqlandingiz (${confidence}% moslik). «Rasmlar → Siz tushgan rasmlar» bo‘limida tasdiqlab portfelga qo‘shing.`,
          "#gallery");
      }
    }

    insertFace.run(uid("face"), photoId, eventRow.id, JSON.stringify(box), JSON.stringify(Array.from(desc)), matchedUserId, confidence, status, now);
  }

  db.prepare("UPDATE event_photos SET faces_count = ? WHERE id = ?").run(validFaces, photoId);
  return { validFaces, matchedUsers };
}

function serializeEvent(row, statsMap, reviewsMap, waitlistMap, commentsMap, announcementsMap, photosCountMap) {
  const regCount = statsMap.get(row.id) || 0;
  const rev = reviewsMap.get(row.id) || { avg: 0, count: 0, items: [] };
  const wlCount = waitlistMap.get(row.id) || 0;
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    date: row.date,
    time: row.time,
    endTime: row.end_time,
    location: row.location,
    university: row.university,
    scope: row.scope,
    capacity: row.capacity,
    participants: regCount,
    waitlistCount: wlCount,
    photosCount: photosCountMap.get(row.id) || 0,
    orderNeeded: Boolean(row.order_needed),
    teamEnabled: Boolean(row.team_enabled),
    teamMaxSize: row.team_max_size,
    targetGroups: row.target_groups || "",
    description: row.description,
    organizer: row.organizer,
    organizerType: row.organizer_type,
    ownerId: row.owner_id,
    status: row.status,
    reviewNote: row.review_note,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    coverUrl: row.cover_url,
    submittedAt: row.submitted_at,
    ratingAvg: rev.avg,
    ratingCount: rev.count,
    reviews: rev.items,
    comments: commentsMap.get(row.id) || [],
    announcements: announcementsMap.get(row.id) || []
  };
}

function computeLeaderboard() {
  const rows = db.prepare(`
    SELECT u.id, u.name, u.group_name, u.university, u.role,
      (SELECT COUNT(*) FROM registrations r WHERE r.user_id = u.id AND r.attended = 1) as attended_count,
      (SELECT COUNT(*) FROM evidence ev WHERE ev.user_id = u.id) as evidence_count,
      (SELECT COUNT(*) FROM evidence ev WHERE ev.user_id = u.id AND ev.ai_verified = 1) as ai_evidence_count,
      (SELECT COUNT(*) FROM events e WHERE e.owner_id = u.id AND e.status = 'approved') as organized_count,
      (SELECT COUNT(*) FROM reviews rv WHERE rv.user_id = u.id) as review_count
    FROM users u
    WHERE u.role IN ('student','organizer','tutor')
  `).all();

  return rows.map(r => {
    const points = r.attended_count * 20 + r.evidence_count * 15 + r.ai_evidence_count * 5 + r.organized_count * 30 + r.review_count * 5;
    let level = "Boshlovchi";
    if (points >= 120) level = "Kampus Yulduzi";
    else if (points >= 70) level = "Faol Lider";
    else if (points >= 35) level = "Faol Ishtirokchi";
    else if (points >= 15) level = "Ilk Qadam";
    return {
      id: r.id,
      name: r.name,
      group: r.group_name,
      university: r.university,
      role: r.role,
      attendedCount: r.attended_count,
      evidenceCount: r.evidence_count,
      aiEvidenceCount: r.ai_evidence_count,
      organizedCount: r.organized_count,
      reviewCount: r.review_count,
      points,
      level
    };
  }).sort((a, b) => b.points - a.points || b.attendedCount - a.attendedCount).slice(0, 20);
}

function computeAnalytics(user) {
  const events = db.prepare("SELECT * FROM events").all();
  const regs = db.prepare("SELECT * FROM registrations").all();
  const waitlists = db.prepare("SELECT * FROM waitlist").all();
  const orders = db.prepare("SELECT * FROM orders").all();
  const photos = db.prepare("SELECT COUNT(*) as c FROM event_photos").get().c;
  const aiFacesMatched = db.prepare("SELECT COUNT(*) as c FROM photo_faces WHERE status IN ('ai_matched','confirmed')").get().c;

  const approved = events.filter(e => e.status === "approved");
  const pending = events.filter(e => e.status === "pending");
  const totalRegs = regs.length;
  const totalAttended = regs.filter(r => r.attended).length;
  const attendanceRate = totalRegs ? Math.round((totalAttended / totalRegs) * 100) : 0;
  const docRequests = regs.filter(r => r.needs_document).length;

  const byCategory = {};
  for (const c of ["tech", "science", "culture", "sport", "volunteer"]) byCategory[c] = { events: 0, registrations: 0 };
  const eventCatMap = new Map();
  for (const e of approved) {
    eventCatMap.set(e.id, e.category);
    if (byCategory[e.category]) byCategory[e.category].events++;
  }
  for (const r of regs) {
    const cat = eventCatMap.get(r.event_id);
    if (cat && byCategory[cat]) byCategory[cat].registrations++;
  }

  const byUniversity = {};
  for (const u of UNIVERSITIES) byUniversity[u] = { events: 0, participants: 0 };
  for (const e of approved) {
    if (!byUniversity[e.university]) byUniversity[e.university] = { events: 0, participants: 0 };
    byUniversity[e.university].events++;
  }
  for (const r of regs) {
    if (!byUniversity[r.university]) byUniversity[r.university] = { events: 0, participants: 0 };
    byUniversity[r.university].participants++;
  }

  const topEvents = approved.map(e => {
    const er = regs.filter(r => r.event_id === e.id);
    const att = er.filter(r => r.attended).length;
    const wl = waitlists.filter(w => w.event_id === e.id).length;
    return {
      id: e.id, title: e.title, category: e.category, date: e.date, capacity: e.capacity,
      registered: er.length, attended: att, waitlist: wl,
      fillRate: Math.min(100, Math.round((er.length / Math.max(1, e.capacity)) * 100))
    };
  }).sort((a, b) => b.registered - a.registered).slice(0, 6);

  return {
    summary: {
      totalEvents: approved.length,
      pendingProposals: pending.length,
      totalRegistrations: totalRegs,
      totalAttended,
      attendanceRate,
      waitlistTotal: waitlists.length,
      docRequests,
      ordersAttached: orders.length,
      galleryPhotos: photos,
      aiFacesMatched
    },
    byCategory,
    byUniversity,
    topEvents,
    scope: user?.role === "admin" ? "all" : "public"
  };
}

function buildStatePayload(session) {
  const user = session ? {
    id: session.user_id,
    login: session.login,
    name: session.name,
    role: session.role,
    kind: session.kind,
    group: session.group_name,
    university: session.university,
    telegram: session.telegram,
    bio: session.bio,
    faceEnrolled: Boolean(session.face_descriptor_json),
    facePhotoUrl: session.face_photo_url ? "/uploads/" + session.face_photo_url : "",
    faceEnrolledAt: session.face_enrolled_at || "",
    requestedRole: session.requested_role || ""
  } : null;

  const visibleEvents = user && user.role === "admin"
    ? db.prepare("SELECT * FROM events ORDER BY date ASC, time ASC").all()
    : user
      ? db.prepare("SELECT * FROM events WHERE status = 'approved' OR owner_id = ? ORDER BY date ASC, time ASC").all(user.id)
      : db.prepare("SELECT * FROM events WHERE status = 'approved' ORDER BY date ASC, time ASC").all();

  const statsMap = new Map();
  for (const row of db.prepare("SELECT event_id, COUNT(*) as c FROM registrations GROUP BY event_id").all()) statsMap.set(row.event_id, row.c);
  const waitlistMap = new Map();
  for (const row of db.prepare("SELECT event_id, COUNT(*) as c FROM waitlist GROUP BY event_id").all()) waitlistMap.set(row.event_id, row.c);
  const photosCountMap = new Map();
  for (const row of db.prepare("SELECT event_id, COUNT(*) as c FROM event_photos GROUP BY event_id").all()) photosCountMap.set(row.event_id, row.c);

  const reviewsMap = new Map();
  for (const r of db.prepare("SELECT * FROM reviews ORDER BY created_at DESC").all()) {
    if (!reviewsMap.has(r.event_id)) reviewsMap.set(r.event_id, { sum: 0, count: 0, avg: 0, items: [] });
    const entry = reviewsMap.get(r.event_id);
    entry.sum += r.rating;
    entry.count++;
    entry.avg = Number((entry.sum / entry.count).toFixed(1));
    entry.items.push({ id: r.id, userId: r.user_id, userName: r.user_name, rating: r.rating, comment: r.comment, createdAt: r.created_at });
  }

  const commentsMap = new Map();
  for (const c of db.prepare("SELECT * FROM comments ORDER BY created_at ASC").all()) {
    if (!commentsMap.has(c.event_id)) commentsMap.set(c.event_id, []);
    commentsMap.get(c.event_id).push({ id: c.id, userId: c.user_id, userName: c.user_name, userRole: c.user_role, body: c.body, createdAt: c.created_at });
  }

  const announcementsMap = new Map();
  for (const a of db.prepare("SELECT * FROM announcements ORDER BY created_at DESC").all()) {
    if (!announcementsMap.has(a.event_id)) announcementsMap.set(a.event_id, []);
    announcementsMap.get(a.event_id).push({ id: a.id, authorName: a.author_name, title: a.title, body: a.body, createdAt: a.created_at });
  }

  const events = visibleEvents.map(row => serializeEvent(row, statsMap, reviewsMap, waitlistMap, commentsMap, announcementsMap, photosCountMap));

  const orders = {};
  for (const o of db.prepare("SELECT event_id, number, date, file_name, uploaded_by, uploaded_at FROM orders").all()) {
    orders[o.event_id] = { number: o.number, date: o.date, fileName: o.file_name, uploadedBy: o.uploaded_by, uploadedAt: o.uploaded_at };
  }

  // Event gallery photos (public for approved events)
  const galleryRows = db.prepare(`
    SELECT ep.*, e.title as event_title, e.date as event_date
    FROM event_photos ep
    JOIN events e ON e.id = ep.event_id
    WHERE e.status = 'approved'
    ORDER BY ep.created_at DESC
    LIMIT 60
  `).all();

  const facesByPhoto = new Map();
  for (const pf of db.prepare(`
    SELECT pf.id, pf.photo_id, pf.box_json, pf.matched_user_id, pf.confidence, pf.status, u.name as matched_name
    FROM photo_faces pf LEFT JOIN users u ON u.id = pf.matched_user_id
  `).all()) {
    if (!facesByPhoto.has(pf.photo_id)) facesByPhoto.set(pf.photo_id, []);
    let box = { x: 0, y: 0, w: 0.2, h: 0.2 };
    try { box = JSON.parse(pf.box_json); } catch {}
    facesByPhoto.get(pf.photo_id).push({
      id: pf.id,
      box,
      matchedUserId: pf.matched_user_id,
      matchedName: pf.status === "confirmed" || pf.matched_user_id === user?.id ? pf.matched_name : null,
      confidence: pf.confidence,
      status: pf.status
    });
  }

  const gallery = galleryRows.map(p => ({
    id: p.id,
    eventId: p.event_id,
    eventTitle: p.event_title,
    eventDate: p.event_date,
    uploaderId: p.uploader_id,
    uploaderName: p.uploader_name,
    url: "/uploads/" + p.file_path,
    caption: p.caption,
    facesCount: p.faces_count,
    faces: facesByPhoto.get(p.id) || [],
    createdAt: p.created_at
  }));

  let registrations = [];
  let myWaitlist = [];
  let evidence = [];
  let savedEventIds = [];
  let notifications = [];
  let aiMatches = [];
  let settings = { ...DEFAULT_SETTINGS };

  if (user) {
    settings = normalizeSettings(session.settings_json);
    registrations = db.prepare("SELECT * FROM registrations WHERE user_id = ? ORDER BY created_at DESC").all(user.id).map(r => ({
      id: r.id, eventId: r.event_id, name: r.name, studentId: r.student_id, group: r.group_name,
      university: r.university, participantType: r.participant_type, needsDocument: Boolean(r.needs_document),
      teamName: r.team_name, teamMembers: r.team_members, code: r.code, verifyCode: r.verify_code,
      attended: Boolean(r.attended), checkedAt: r.checked_at,
      aiVerified: Boolean(r.ai_verified), aiConfidence: r.ai_confidence, aiPhotoUrl: r.ai_photo_url ? "/uploads/" + r.ai_photo_url : "",
      usedAt: r.used_at, createdAt: r.created_at
    }));

    myWaitlist = db.prepare("SELECT * FROM waitlist WHERE user_id = ? ORDER BY created_at ASC").all(user.id).map(w => {
      const pos = db.prepare("SELECT COUNT(*) as c FROM waitlist WHERE event_id = ? AND created_at <= ?").get(w.event_id, w.created_at).c;
      return { id: w.id, eventId: w.event_id, position: pos, needsDocument: Boolean(w.needs_document), teamName: w.team_name, createdAt: w.created_at };
    });

    evidence = db.prepare("SELECT * FROM evidence WHERE user_id = ? ORDER BY created_at DESC").all(user.id).map(ev => ({
      id: ev.id, registrationId: ev.registration_id, eventId: ev.event_id, type: ev.mime_type,
      url: "/uploads/" + ev.file_path, note: ev.note,
      aiVerified: Boolean(ev.ai_verified), aiConfidence: ev.ai_confidence, sourcePhotoId: ev.source_photo_id,
      createdAt: ev.created_at
    }));

    aiMatches = db.prepare(`
      SELECT pf.id as face_id, pf.photo_id, pf.event_id, pf.box_json, pf.confidence, pf.status, pf.created_at,
             ep.file_path, ep.uploader_name, ep.caption, e.title as event_title, e.date as event_date
      FROM photo_faces pf
      JOIN event_photos ep ON ep.id = pf.photo_id
      JOIN events e ON e.id = pf.event_id
      WHERE pf.matched_user_id = ? AND pf.status IN ('ai_matched', 'confirmed')
      ORDER BY CASE pf.status WHEN 'ai_matched' THEN 0 ELSE 1 END, pf.created_at DESC
    `).all(user.id).map(m => {
      let box = { x: 0, y: 0, w: 0.2, h: 0.2 };
      try { box = JSON.parse(m.box_json); } catch {}
      return {
        faceId: m.face_id,
        photoId: m.photo_id,
        eventId: m.event_id,
        eventTitle: m.event_title,
        eventDate: m.event_date,
        uploaderName: m.uploader_name,
        caption: m.caption,
        url: "/uploads/" + m.file_path,
        box,
        confidence: m.confidence,
        status: m.status,
        createdAt: m.created_at
      };
    });

    savedEventIds = db.prepare("SELECT event_id FROM saved_events WHERE user_id = ?").all(user.id).map(s => s.event_id);
    notifications = db.prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30").all(user.id).map(n => ({
      id: n.id, kind: n.kind, title: n.title, body: n.body, link: n.link, isRead: Boolean(n.is_read), createdAt: n.created_at
    }));
  }

  return {
    authenticated: Boolean(user),
    csrf: session?.csrf || "",
    profile: user,
    role: user?.role || "guest",
    settings,
    universities: UNIVERSITIES,
    events,
    registrations,
    waitlist: myWaitlist,
    orders,
    evidence,
    gallery,
    aiMatches,
    savedEventIds,
    notifications,
    leaderboard: computeLeaderboard(),
    analytics: computeAnalytics(user)
  };
}

function requireAuth(req, res, session) {
  if (!session) {
    sendError(res, 401, "Davom etish uchun hisobingizga kiring.");
    return false;
  }
  if (req.method !== "GET" && req.method !== "HEAD" && session.authType !== "bearer") {
    const sentCsrf = req.headers["x-csrf-token"];
    if (!sentCsrf || sentCsrf !== session.csrf) {
      sendError(res, 403, "Xavfsizlik tokeni mos kelmadi. Sahifani yangilang.");
      return false;
    }
  }
  return true;
}

function canManageEvent(session, eventRow) {
  if (!session || !eventRow) return false;
  if (session.role === "admin") return true;
  return eventRow.owner_id === session.user_id;
}

function saveUploadedFile(subdir, file, allowedMimes, maxBytes) {
  if (!file || !file.buffer || file.size === 0) throw Object.assign(new Error("Fayl tanlanmagan."), { status: 400 });
  if (file.size > maxBytes) throw Object.assign(new Error(`Fayl hajmi ${Math.round(maxBytes / 1024 / 1024)} MB dan oshmasligi kerak.`), { status: 400 });
  const detected = detectFileSignature(file.buffer);
  if (!detected || !allowedMimes.includes(detected.mime)) throw Object.assign(new Error("Fayl formati qo‘llab-quvvatlanmaydi yoki buzilgan."), { status: 400 });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${detected.ext}`;
  const relPath = `${subdir}/${filename}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, relPath), file.buffer);
  return { relPath, mime: detected.mime, originalName: file.filename };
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

function promoteFromWaitlist(eventRow) {
  const next = db.prepare("SELECT * FROM waitlist WHERE event_id = ? ORDER BY created_at ASC LIMIT 1").get(eventRow.id);
  if (!next) return null;
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(next.user_id);
  if (!user) {
    db.prepare("DELETE FROM waitlist WHERE id = ?").run(next.id);
    return null;
  }
  const code = makeTicketCode();
  const verifyCode = makeVerifyCode();
  const kindLabels = { student: "Talaba", organizer: "Tashkilotchi", tutor: "Tyutor", teacher: "Ustoz", admin: "Mas’ul" };
  db.prepare(`
    INSERT INTO registrations (id, event_id, user_id, name, student_id, group_name, university, participant_type, needs_document, team_name, team_members, code, verify_code, attended, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(uid("r"), eventRow.id, user.id, user.name, user.id, user.group_name, user.university, kindLabels[user.kind] || "Talaba", next.needs_document, next.team_name, next.team_members, code, verifyCode, new Date().toISOString());
  db.prepare("DELETE FROM waitlist WHERE id = ?").run(next.id);
  notify(user.id, "success", "Kutish ro‘yxatidan joy ochildi!", `“${eventRow.title}” tadbirida joy ochildi va siz avtomatik ro‘yxatga olindingiz! Chipta: ${code}`, "#registrations");
  return { userId: user.id, name: user.name, code };
}

function buildIcs(ev) {
  const dtStart = `${ev.date.replace(/-/g, "")}T${ev.time.replace(":", "")}00`;
  const dtEnd = `${ev.date.replace(/-/g, "")}T${ev.end_time.replace(":", "")}00`;
  const esc = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Renesans Tadbirlar//UZ", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:${ev.id}@renesans-tadbir.uz`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;TZID=Asia/Tashkent:${dtStart}`, `DTEND;TZID=Asia/Tashkent:${dtEnd}`,
    `SUMMARY:${esc(ev.title)}`, `DESCRIPTION:${esc(ev.description)}`, `LOCATION:${esc(ev.location + ", " + ev.university)}`,
    "END:VEVENT", "END:VCALENDAR"
  ].join("\r\n");
}

function serveStaticFile(res, baseDir, reqPath) {
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.join(baseDir, safePath);
  if (!fullPath.startsWith(baseDir) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) return false;
  const ext = path.extname(fullPath).toLowerCase();
  const mime = MIME_TYPES[ext] || "application/octet-stream";
  const cacheControl = [".webp", ".png", ".jpg", ".bin"].includes(ext) ? "public, max-age=604800" : "no-cache";
  res.writeHead(200, { "Content-Type": mime, "Cache-Control": cacheControl, "X-Content-Type-Options": "nosniff", ...(res._corsHeaders || {}) });
  fs.createReadStream(fullPath).pipe(res);
  return true;
}

async function handleApi(req, res, url) {
  const method = req.method;
  const pathname = url.pathname;
  const session = getSession(req);

  if (method === "GET" && pathname === "/api/health") {
    const usersCount = db.prepare("SELECT COUNT(*) as c FROM users").get().c;
    return sendJson(res, 200, {
      status: "ok",
      service: "renesans-tadbirlar-api",
      version: "2.0.0",
      db: "connected",
      users: usersCount,
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
  }

  if (method === "GET" && pathname === "/api/openapi.json") {
    const proto = req.headers["x-forwarded-proto"] || "http";
    const originUrl = req.headers.host ? `${proto}://${req.headers.host}` : "";
    return sendJson(res, 200, buildOpenApiSpec(originUrl));
  }

  if (method === "GET" && (pathname === "/api/state" || pathname === "/api/bootstrap")) {
    return sendJson(res, 200, buildStatePayload(session));
  }

  if (method === "POST" && pathname === "/api/auth/login") {
    const { fields } = await parseRequestBody(req, 64 * 1024);
    const login = String(fields.login || "").trim().toLowerCase();
    const password = String(fields.password || "");
    if (!login || !password) return sendError(res, 400, "ID/login va parolni kiriting.");
    const user = db.prepare("SELECT * FROM users WHERE lower(login) = ? OR lower(id) = ?").get(login, login);
    if (!user || !verifyPassword(password, user.password_hash)) return sendError(res, 401, "Login/ID yoki parol noto‘g‘ri.");
    const sess = createSession(user.id);
    return sendJson(res, 200, { ok: true, userId: user.id, token: sess.token, csrf: sess.csrf }, { "Set-Cookie": sessionCookieHeader(sess.token) });
  }

  if (method === "POST" && pathname === "/api/auth/register") {
    const { fields } = await parseRequestBody(req, 64 * 1024);
    const name = String(fields.name || "").trim();
    const login = String(fields.login || "").trim().toLowerCase();
    const password = String(fields.password || "");
    const group = String(fields.group || "").trim();
    const university = String(fields.university || UNIVERSITIES[0]).trim();
    const requestedRole = ["tutor", "organizer"].includes(fields.requestedRole) ? fields.requestedRole : "";

    if (name.length < 3 || name.length > 80) return sendError(res, 400, "Ism va familiyangizni to‘liq kiriting.");
    if (!/^[a-z0-9._-]{3,32}$/.test(login)) return sendError(res, 400, "Login 3–32 ta lotin harfi, raqam yoki . _ - dan iborat bo‘lsin.");
    if (password.length < 6) return sendError(res, 400, "Parol kamida 6 belgidan iborat bo‘lsin.");
    if (!UNIVERSITIES.includes(university)) return sendError(res, 400, "Universitetni tanlang.");
    if (!group) return sendError(res, 400, "Guruh yoki kafedra nomini kiriting.");
    if (db.prepare("SELECT id FROM users WHERE lower(login) = ?").get(login)) return sendError(res, 409, "Bu login allaqachon band.");

    // Real RBAC: self-registration starts as verified student; tutor/organizer role requests go to Admin for approval
    const userId = `ST-2026-${String(Math.floor(100 + Math.random() * 899))}`;
    db.prepare(`
      INSERT INTO users (id, login, password_hash, name, role, kind, group_name, university, telegram, bio, settings_json, requested_role, created_at)
      VALUES (?, ?, ?, ?, 'student', 'student', ?, ?, ?, '', ?, ?, ?)
    `).run(userId, login, hashPassword(password), name, group, university, String(fields.telegram || "").trim(), JSON.stringify(DEFAULT_SETTINGS), requestedRole, new Date().toISOString());

    notify(userId, "success", "Renesans platformasiga xush kelibsiz!",
      requestedRole
        ? `Hisobingiz yaratildi (ID: ${userId}). ${requestedRole === "tutor" ? "Tyutor" : "Tashkilotchi"} roli so‘rovingiz mas’ulga yuborildi.`
        : `Hisobingiz yaratildi (ID: ${userId}). «Rasmlar» bo‘limida o‘z suratingizni qo‘shing!`, "#gallery");

    if (requestedRole) {
      const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all();
      for (const a of admins) {
        notify(a.id, "warning", "Yangi rol so‘rovi", `${name} (${userId}) ${requestedRole === "tutor" ? "Tyutor" : "Tashkilotchi"} rolini so‘radi.`, "#review");
      }
    }
    const sess = createSession(userId);
    return sendJson(res, 201, { ok: true, userId, token: sess.token, csrf: sess.csrf }, { "Set-Cookie": sessionCookieHeader(sess.token) });
  }

  if (method === "POST" && pathname === "/api/auth/logout") {
    if (session) db.prepare("DELETE FROM sessions WHERE token = ?").run(session.token);
    return sendJson(res, 200, { ok: true }, { "Set-Cookie": sessionCookieHeader("", 0) });
  }

  const icsMatch = /^\/api\/events\/([^/]+)\/ics$/.exec(pathname);
  if (method === "GET" && icsMatch) {
    const ev = db.prepare("SELECT * FROM events WHERE id = ? AND status = 'approved'").get(decodeURIComponent(icsMatch[1]));
    if (!ev) return sendError(res, 404, "Tadbir topilmadi.");
    res.writeHead(200, { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="renesans-${ev.id}.ics"`, ...(res._corsHeaders || {}) });
    return res.end(buildIcs(ev));
  }

  if (!requireAuth(req, res, session)) return;

  /* ---------------- PASSWORD CHANGE & ADMIN USER/ROLE MANAGEMENT ---------------- */
  if (method === "POST" && pathname === "/api/auth/change-password") {
    const { fields } = await parseRequestBody(req, 16 * 1024);
    const currentPassword = String(fields.currentPassword || "");
    const newPassword = String(fields.newPassword || "");
    if (!verifyPassword(currentPassword, session.password_hash)) return sendError(res, 400, "Joriy parol noto‘g‘ri.");
    if (newPassword.length < 6) return sendError(res, 400, "Yangi parol kamida 6 belgidan iborat bo‘lsin.");
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(newPassword), session.user_id);
    return sendJson(res, 200, { ok: true });
  }

  if (method === "GET" && pathname === "/api/admin/users") {
    if (session.role !== "admin") return sendError(res, 403, "Faqat universitet mas’uli foydalanuvchilarni boshqara oladi.");
    const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
    const rows = q
      ? db.prepare(`
          SELECT id, login, name, role, group_name, university, requested_role, face_enrolled_at, created_at
          FROM users
          WHERE lower(id) LIKE ? OR lower(name) LIKE ? OR lower(login) LIKE ? OR lower(group_name) LIKE ?
          ORDER BY CASE WHEN requested_role != '' THEN 0 ELSE 1 END, created_at DESC LIMIT 100
        `).all(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`)
      : db.prepare(`
          SELECT id, login, name, role, group_name, university, requested_role, face_enrolled_at, created_at
          FROM users
          ORDER BY CASE WHEN requested_role != '' THEN 0 ELSE 1 END, created_at DESC LIMIT 100
        `).all();
    return sendJson(res, 200, { users: rows });
  }

  if (method === "POST" && pathname === "/api/admin/users") {
    if (session.role !== "admin") return sendError(res, 403, "Ruxsat yo‘q.");
    const { fields } = await parseRequestBody(req, 32 * 1024);
    const name = String(fields.name || "").trim();
    const login = String(fields.login || "").trim().toLowerCase();
    const password = String(fields.password || "");
    const role = ["student", "organizer", "tutor", "admin"].includes(fields.role) ? fields.role : "student";
    const group = String(fields.group || "").trim();
    const university = String(fields.university || UNIVERSITIES[0]).trim();
    const customId = String(fields.id || "").trim().toUpperCase();

    if (name.length < 3) return sendError(res, 400, "Ism va familiyani kiriting.");
    if (!/^[a-z0-9._-]{3,32}$/.test(login)) return sendError(res, 400, "Login formati noto‘g‘ri.");
    if (password.length < 6) return sendError(res, 400, "Parol kamida 6 belgidan iborat bo‘lsin.");
    if (db.prepare("SELECT id FROM users WHERE lower(login) = ?").get(login)) return sendError(res, 409, "Bu login allaqachon band.");

    const prefix = role === "admin" ? "ADM" : role === "tutor" ? "TUT" : role === "organizer" ? "ORG" : "ST";
    const userId = customId || `${prefix}-2026-${String(Math.floor(100 + Math.random() * 899))}`;
    if (db.prepare("SELECT id FROM users WHERE id = ?").get(userId)) return sendError(res, 409, "Bu Universitet IDsi allaqachon mavjud.");

    db.prepare(`
      INSERT INTO users (id, login, password_hash, name, role, kind, group_name, university, telegram, bio, settings_json, requested_role, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '', ?, '', ?)
    `).run(userId, login, hashPassword(password), name, role, role, group, university, JSON.stringify(DEFAULT_SETTINGS), new Date().toISOString());
    return sendJson(res, 201, { ok: true, id: userId });
  }

  const adminRoleMatch = /^\/api\/admin\/users\/([^/]+)\/role$/.exec(pathname);
  if (method === "PATCH" && adminRoleMatch) {
    if (session.role !== "admin") return sendError(res, 403, "Faqat mas’ul rol o‘zgartira oladi.");
    const targetId = decodeURIComponent(adminRoleMatch[1]);
    if (targetId === session.user_id) return sendError(res, 400, "O‘zingizning mas’ul rolingizni o‘zgartira olmaysiz.");
    const { fields } = await parseRequestBody(req, 16 * 1024);
    const nextRole = ["student", "organizer", "tutor", "admin"].includes(fields.role) ? fields.role : "";
    if (!nextRole) return sendError(res, 400, "Noto‘g‘ri rol.");
    const target = db.prepare("SELECT * FROM users WHERE id = ?").get(targetId);
    if (!target) return sendError(res, 404, "Foydalanuvchi topilmadi.");
    db.prepare("UPDATE users SET role = ?, kind = ?, requested_role = '' WHERE id = ?").run(nextRole, nextRole, targetId);
    const labels = { student: "Talaba", organizer: "Tashkilotchi", tutor: "Tyutor", admin: "Mas’ul" };
    notify(targetId, "success", "Rolingiz yangilandi!", `Universitet mas’uli sizga «${labels[nextRole]}» huquqini berdi.`, "#events");
    return sendJson(res, 200, { ok: true });
  }

  /* ---------------- AI FACE ENROLLMENT & AUTO-DISCOVERY ---------------- */
  if (method === "POST" && pathname === "/api/face/enroll") {
    const { fields, files } = await parseRequestBody(req, 10 * 1024 * 1024);
    const descriptor = parseDescriptor(fields.descriptor);
    if (!descriptor) return sendError(res, 400, "AI yuz vektori (128-D) topilmadi. Yuzingiz aniq ko‘ringan rasm tanlang.");
    const saved = saveUploadedFile("faces", files.photo, ["image/jpeg", "image/png", "image/webp"], 8 * 1024 * 1024);
    const now = new Date().toISOString();
    db.prepare("UPDATE users SET face_photo_url = ?, face_descriptor_json = ?, face_enrolled_at = ? WHERE id = ?")
      .run(saved.relPath, JSON.stringify(Array.from(descriptor)), now, session.user_id);

    const matchedCount = rescanPhotosForUser(session.user_id, session.name, descriptor);
    return sendJson(res, 200, { ok: true, facePhotoUrl: "/uploads/" + saved.relPath, matchedCount });
  }

  if (method === "POST" && pathname === "/api/face/rescan") {
    const desc = parseDescriptor(session.face_descriptor_json);
    if (!desc) return sendError(res, 400, "Avval yuz etaloningizni ro‘yxatdan o‘tkazing.");
    const matchedCount = rescanPhotosForUser(session.user_id, session.name, desc);
    return sendJson(res, 200, { ok: true, matchedCount });
  }

  if (method === "DELETE" && pathname === "/api/face/enroll") {
    db.prepare("UPDATE users SET face_photo_url = '', face_descriptor_json = '', face_enrolled_at = '' WHERE id = ?").run(session.user_id);
    db.prepare("UPDATE photo_faces SET matched_user_id = NULL, confidence = 0, status = 'unmatched' WHERE matched_user_id = ? AND status = 'ai_matched'").run(session.user_id);
    return sendJson(res, 200, { ok: true });
  }

  const faceActionMatch = /^\/api\/face\/matches\/([^/]+)\/(confirm|reject)$/.exec(pathname);
  if (method === "POST" && faceActionMatch) {
    const faceId = decodeURIComponent(faceActionMatch[1]);
    const action = faceActionMatch[2];
    const pf = db.prepare(`
      SELECT pf.*, ep.file_path, ep.uploader_name, ep.caption, e.title as event_title
      FROM photo_faces pf
      JOIN event_photos ep ON ep.id = pf.photo_id
      JOIN events e ON e.id = pf.event_id
      WHERE pf.id = ? AND pf.matched_user_id = ?
    `).get(faceId, session.user_id);
    if (!pf) return sendError(res, 404, "AI yuz mosligi topilmadi.");

    if (action === "reject") {
      db.prepare("UPDATE photo_faces SET status = 'rejected', matched_user_id = NULL, confidence = 0 WHERE id = ?").run(faceId);
      return sendJson(res, 200, { ok: true, status: "rejected" });
    }

    // Confirm! Add to student's Social Activity Portfolio & link AI photo proof to registration!
    db.prepare("UPDATE photo_faces SET status = 'confirmed' WHERE id = ?").run(faceId);

    // Ensure registration exists or update existing registration with AI photo proof
    let reg = db.prepare("SELECT * FROM registrations WHERE event_id = ? AND user_id = ?").get(pf.event_id, session.user_id);
    if (!reg) {
      // Student attended & was photographed by someone else, create a confirmed record so it counts in their annual social activity portfolio!
      const kindLabels = { student: "Talaba", organizer: "Tashkilotchi", tutor: "Tyutor", teacher: "Ustoz", admin: "Mas’ul" };
      const regId = uid("r");
      db.prepare(`
        INSERT INTO registrations (id, event_id, user_id, name, student_id, group_name, university, participant_type, needs_document, code, verify_code, attended, checked_at, ai_verified, ai_confidence, ai_photo_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 1, ?, 1, ?, ?, ?)
      `).run(regId, pf.event_id, session.user_id, session.name, session.user_id, session.group_name, session.university, kindLabels[session.kind] || "Talaba", makeTicketCode(), makeVerifyCode(), new Date().toISOString(), pf.confidence, pf.file_path, new Date().toISOString());
      reg = db.prepare("SELECT * FROM registrations WHERE id = ?").get(regId);
    } else {
      db.prepare("UPDATE registrations SET ai_verified = 1, ai_confidence = MAX(ai_confidence, ?), ai_photo_url = ?, attended = 1, checked_at = COALESCE(checked_at, ?) WHERE id = ?")
        .run(pf.confidence, pf.file_path, new Date().toISOString(), reg.id);
    }

    const existsEvi = db.prepare("SELECT id FROM evidence WHERE user_id = ? AND source_photo_id = ?").get(session.user_id, pf.photo_id);
    if (!existsEvi) {
      const ext = path.extname(pf.file_path).toLowerCase();
      const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
      const note = `AI yuz tanish orqali tasdiqlangan (${pf.confidence}% moslik) — ${pf.uploader_name} yuklagan tadbir rasmidan olindi.${pf.caption ? " " + pf.caption : ""}`;
      db.prepare(`
        INSERT INTO evidence (id, registration_id, event_id, user_id, mime_type, file_path, note, ai_verified, ai_confidence, source_photo_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
      `).run(uid("media"), reg.id, pf.event_id, session.user_id, mime, pf.file_path, note, pf.confidence, pf.photo_id, new Date().toISOString());
    }

    return sendJson(res, 200, { ok: true, status: "confirmed" });
  }

  /* ---------------- ANNUAL SOCIAL ACTIVITY PORTFOLIO PDF ---------------- */
  if (method === "GET" && pathname === "/api/portfolio/pdf") {
    const year = String(url.searchParams.get("year") || tashkentDay().slice(0, 4)).slice(0, 4);
    const rows = db.prepare(`
      SELECT r.*, e.title, e.date
      FROM registrations r
      JOIN events e ON e.id = r.event_id
      WHERE r.user_id = ? AND r.attended = 1 AND e.date LIKE ?
      ORDER BY e.date DESC
    `).all(session.user_id, `${year}-%`);

    const eviRows = db.prepare(`
      SELECT ev.* FROM evidence ev
      JOIN events e ON e.id = ev.event_id
      WHERE ev.user_id = ? AND e.date LIKE ?
    `).all(session.user_id, `${year}-%`);

    const aiVerifiedPhotos = eviRows.filter(x => x.ai_verified).length;
    const board = computeLeaderboard();
    const me = board.find(b => b.id === session.user_id) || { points: rows.length * 20 + eviRows.length * 15, level: "Faol Ishtirokchi" };
    const portfolioCode = `PORT-${year}-${session.user_id.replace(/[^A-Z0-9]/g, "")}`;

    const pdfBuf = generateAnnualPortfolioPdf({
      studentName: session.name,
      studentId: session.user_id,
      studentGroup: session.group_name,
      university: session.university,
      year,
      totalPoints: me.points,
      level: me.level,
      events: rows.map(r => ({ title: r.title, date: r.date, aiVerified: Boolean(r.ai_verified) })),
      evidenceCount: eviRows.length,
      aiVerifiedPhotos,
      portfolioCode
    });

    res.writeHead(200, {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Renesans-Ijtimoiy-Faollik-${year}-${session.user_id}.pdf"`,
      ...(res._corsHeaders || {})
    });
    return res.end(pdfBuf);
  }

  /* ---------------- ATTENDANCE & NB VERIFICATION DOSSIER ---------------- */
  if (method === "GET" && pathname === "/api/attendance-check") {
    if (!["admin", "tutor", "organizer"].includes(session.role)) {
      return sendError(res, 403, "Talaba davomatini faqat tyutor, tashkilotchi yoki mas’ul tekshira oladi.");
    }
    const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
    const students = q
      ? db.prepare(`
          SELECT id, name, group_name, university, role, face_photo_url
          FROM users
          WHERE role = 'student' AND (lower(id) LIKE ? OR lower(name) LIKE ? OR lower(group_name) LIKE ?)
          ORDER BY name ASC LIMIT 20
        `).all(`%${q}%`, `%${q}%`, `%${q}%`)
      : db.prepare("SELECT id, name, group_name, university, role, face_photo_url FROM users WHERE role = 'student' ORDER BY name ASC LIMIT 20").all();

    const dossiers = students.map(st => {
      const regs = db.prepare(`
        SELECT r.id, r.event_id, r.code, r.verify_code, r.attended, r.checked_at, r.ai_verified, r.ai_confidence, r.needs_document, r.used_at,
               e.title, e.date, e.time, e.end_time, o.number as order_number
        FROM registrations r
        JOIN events e ON e.id = r.event_id
        LEFT JOIN orders o ON o.event_id = r.event_id
        WHERE r.user_id = ?
        ORDER BY e.date DESC
      `).all(st.id);
      const photos = db.prepare("SELECT COUNT(*) as c FROM evidence WHERE user_id = ?").get(st.id).c;
      return {
        id: st.id,
        name: st.name,
        group: st.group_name,
        university: st.university,
        hasFaceId: Boolean(st.face_photo_url),
        photosCount: photos,
        attendedTotal: regs.filter(r => r.attended).length,
        registeredTotal: regs.length,
        records: regs.map(r => ({
          eventId: r.event_id,
          eventTitle: r.title,
          date: r.date,
          time: `${r.time} – ${r.end_time}`,
          ticketCode: r.code,
          verifyCode: r.verify_code,
          attended: Boolean(r.attended),
          checkedAt: r.checked_at,
          aiVerified: Boolean(r.ai_verified),
          aiConfidence: r.ai_confidence,
          needsDocument: Boolean(r.needs_document),
          orderNumber: r.order_number || "",
          nbUsedAt: r.used_at
        }))
      };
    });
    return sendJson(res, 200, { students: dossiers });
  }

  /* ---------------- PROFILE & NOTIFICATIONS ---------------- */
  if (method === "PATCH" && pathname === "/api/profile") {
    const { fields } = await parseRequestBody(req, 64 * 1024);
    const nextSettings = fields.settings ? normalizeSettings({ ...normalizeSettings(session.settings_json), ...fields.settings }) : normalizeSettings(session.settings_json);
    const name = fields.name !== undefined ? String(fields.name).trim() : session.name;
    const group = fields.group !== undefined ? String(fields.group).trim() : session.group_name;
    const university = fields.university !== undefined ? String(fields.university).trim() : session.university;
    const telegram = fields.telegram !== undefined ? String(fields.telegram).trim().slice(0, 50) : session.telegram;
    const bio = fields.bio !== undefined ? String(fields.bio).trim().slice(0, 300) : session.bio;

    if (name.length < 3 || name.length > 80) return sendError(res, 400, "Ism va familiya kamida 3 belgidan iborat bo‘lsin.");
    if (!UNIVERSITIES.includes(university)) return sendError(res, 400, "Universitetni ro‘yxatdan tanlang.");

    db.prepare("UPDATE users SET name = ?, group_name = ?, university = ?, telegram = ?, bio = ?, settings_json = ? WHERE id = ?")
      .run(name, group, university, telegram, bio, JSON.stringify(nextSettings), session.user_id);
    return sendJson(res, 200, { ok: true, settings: nextSettings });
  }

  if (method === "POST" && pathname === "/api/notifications/read") {
    db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").run(session.user_id);
    return sendJson(res, 200, { ok: true });
  }

  /* ---------------- EVENTS CRUD & WORKFLOWS ---------------- */
  if (method === "POST" && pathname === "/api/events") {
    const { fields, files } = await parseRequestBody(req, 8 * 1024 * 1024);
    const v = validateEventPayload(fields, false);
    let coverUrl = "";
    if (files.cover && files.cover.size > 0) {
      const saved = saveUploadedFile("covers", files.cover, ["image/jpeg", "image/png", "image/webp"], 5 * 1024 * 1024);
      coverUrl = "/uploads/" + saved.relPath;
    }
    const id = uid("e");
    const status = session.role === "admin" ? "approved" : "pending";
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO events (id, title, category, date, time, end_time, location, university, scope, capacity, order_needed, team_enabled, team_max_size, target_groups, description, organizer, organizer_type, owner_id, status, review_note, reviewed_by, reviewed_at, cover_url, submitted_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?)
    `).run(id, v.title, v.category, v.date, v.time, v.endTime, v.location, v.university, v.scope, v.capacity, v.orderNeeded ? 1 : 0, v.teamEnabled ? 1 : 0, v.teamMaxSize, v.targetGroups, v.description, v.organizer, v.organizerType, session.user_id, status, status === "approved" ? session.name : "", status === "approved" ? now : "", coverUrl, now, now);

    if (status === "pending") {
      const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all();
      for (const a of admins) {
        notify(a.id, "warning", `Yangi ${v.organizerType.toLowerCase()} arizasi`, `${session.name} “${v.title}” tadbirini tasdiqlashga yubordi.`, "#review");
      }
    }
    return sendJson(res, 201, { ok: true, id, status });
  }

  const evMatch = /^\/api\/events\/([^/]+)(?:\/([^/]+))?$/.exec(pathname);
  if (evMatch) {
    const eventId = decodeURIComponent(evMatch[1]);
    const sub = evMatch[2] || "";
    const ev = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId);
    if (!ev) return sendError(res, 404, "Tadbir topilmadi.");

    if (method === "PUT" && !sub) {
      if (!canManageEvent(session, ev)) return sendError(res, 403, "Faqat tadbir muallifi yoki mas’ul tahrirlay oladi.");
      const { fields, files } = await parseRequestBody(req, 8 * 1024 * 1024);
      const v = validateEventPayload(fields, true);
      let coverUrl = ev.cover_url;
      if (files.cover && files.cover.size > 0) {
        const saved = saveUploadedFile("covers", files.cover, ["image/jpeg", "image/png", "image/webp"], 5 * 1024 * 1024);
        coverUrl = "/uploads/" + saved.relPath;
      }
      const nextStatus = ev.status === "rejected" && session.role !== "admin" ? "pending" : ev.status;
      db.prepare(`
        UPDATE events SET title=?, category=?, date=?, time=?, end_time=?, location=?, university=?, scope=?, capacity=?, order_needed=?, team_enabled=?, team_max_size=?, target_groups=?, description=?, organizer=?, organizer_type=?, cover_url=?, status=?, updated_at=?
        WHERE id=?
      `).run(v.title, v.category, v.date, v.time, v.endTime, v.location, v.university, v.scope, v.capacity, v.orderNeeded ? 1 : 0, v.teamEnabled ? 1 : 0, v.teamMaxSize, v.targetGroups, v.description, v.organizer, v.organizerType, coverUrl, nextStatus, new Date().toISOString(), ev.id);
      return sendJson(res, 200, { ok: true, status: nextStatus });
    }

    if (method === "DELETE" && !sub) {
      if (!canManageEvent(session, ev)) return sendError(res, 403, "Tadbirni o‘chirish huquqingiz yo‘q.");
      db.prepare("DELETE FROM events WHERE id = ?").run(ev.id);
      return sendJson(res, 200, { ok: true });
    }

    // Upload group photo to Event Gallery with real AI multi-face recognition!
    if (method === "POST" && sub === "photos") {
      if (ev.status !== "approved") return sendError(res, 400, "Faqat tasdiqlangan tadbirga rasm yuklash mumkin.");
      const { fields, files } = await parseRequestBody(req, 12 * 1024 * 1024);
      const saved = saveUploadedFile("gallery", files.photo, ["image/jpeg", "image/png", "image/webp"], 10 * 1024 * 1024);
      const caption = String(fields.caption || "").trim().slice(0, 300);
      const photoId = uid("photo");
      db.prepare(`
        INSERT INTO event_photos (id, event_id, uploader_id, uploader_name, file_path, caption, faces_count, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?)
      `).run(photoId, ev.id, session.user_id, session.name, saved.relPath, caption, new Date().toISOString());

      const { validFaces, matchedUsers } = indexPhotoFaces(photoId, ev, fields.faces, session.user_id);
      return sendJson(res, 201, { ok: true, photoId, url: "/uploads/" + saved.relPath, facesCount: validFaces, matchedUsers });
    }

    if (method === "POST" && sub === "bookmark") {
      if (ev.status !== "approved") return sendError(res, 400, "Faqat tasdiqlangan tadbirlarni saqlash mumkin.");
      const existing = db.prepare("SELECT 1 FROM saved_events WHERE user_id = ? AND event_id = ?").get(session.user_id, ev.id);
      if (existing) {
        db.prepare("DELETE FROM saved_events WHERE user_id = ? AND event_id = ?").run(session.user_id, ev.id);
        return sendJson(res, 200, { ok: true, saved: false });
      }
      db.prepare("INSERT INTO saved_events (user_id, event_id, created_at) VALUES (?, ?, ?)").run(session.user_id, ev.id, new Date().toISOString());
      return sendJson(res, 200, { ok: true, saved: true });
    }

    if (method === "POST" && sub === "join") {
      if (ev.status !== "approved") return sendError(res, 400, "Bu tadbirga ro‘yxat ochilmagan.");
      if (eventEnded(ev)) return sendError(res, 400, "Bu tadbir yakunlangan.");
      if (ev.scope === "internal" && ev.university !== session.university && session.role !== "admin") {
        return sendError(res, 403, "Bu tadbir faqat mezbon universitet uchun.");
      }
      if (db.prepare("SELECT id FROM registrations WHERE event_id = ? AND user_id = ?").get(ev.id, session.user_id)) {
        return sendError(res, 409, "Siz allaqachon ro‘yxatdan o‘tgansiz.");
      }
      const { fields } = await parseRequestBody(req, 32 * 1024);
      const needsDoc = Boolean(fields.needsDocument);
      const teamName = ev.team_enabled ? String(fields.teamName || "").trim().slice(0, 60) : "";
      const teamMembers = ev.team_enabled ? String(fields.teamMembers || "").trim().slice(0, 240) : "";
      const regCount = db.prepare("SELECT COUNT(*) as c FROM registrations WHERE event_id = ?").get(ev.id).c;

      if (regCount >= ev.capacity) {
        if (db.prepare("SELECT id FROM waitlist WHERE event_id = ? AND user_id = ?").get(ev.id, session.user_id)) {
          return sendError(res, 409, "Siz allaqachon kutish ro‘yxatidasiz.");
        }
        db.prepare("INSERT INTO waitlist (id, event_id, user_id, needs_document, team_name, team_members, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
          .run(uid("wl"), ev.id, session.user_id, needsDoc ? 1 : 0, teamName, teamMembers, new Date().toISOString());
        const pos = db.prepare("SELECT COUNT(*) as c FROM waitlist WHERE event_id = ?").get(ev.id).c;
        notify(session.user_id, "info", "Kutish ro‘yxatiga qo‘shildingiz", `“${ev.title}” tadbirida ${pos}-navbatdasiz.`, "#registrations");
        return sendJson(res, 200, { ok: true, waitlisted: true, position: pos });
      }

      const code = makeTicketCode();
      const verifyCode = makeVerifyCode();
      const kindLabels = { student: "Talaba", organizer: "Tashkilotchi", tutor: "Tyutor", teacher: "Ustoz", admin: "Mas’ul" };
      db.prepare(`
        INSERT INTO registrations (id, event_id, user_id, name, student_id, group_name, university, participant_type, needs_document, team_name, team_members, code, verify_code, attended, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
      `).run(uid("r"), ev.id, session.user_id, session.name, session.user_id, session.group_name, session.university, kindLabels[session.kind] || "Talaba", needsDoc ? 1 : 0, teamName, teamMembers, code, verifyCode, new Date().toISOString());
      db.prepare("DELETE FROM waitlist WHERE event_id = ? AND user_id = ?").run(ev.id, session.user_id);
      notify(session.user_id, "success", "Ro‘yxatdan o‘tdingiz!", `“${ev.title}” tadbiriga QR chiptangiz tayyor: ${code}`, "#registrations");
      return sendJson(res, 201, { ok: true, waitlisted: false, code });
    }

    if (method === "POST" && sub === "waitlist-leave") {
      db.prepare("DELETE FROM waitlist WHERE event_id = ? AND user_id = ?").run(ev.id, session.user_id);
      return sendJson(res, 200, { ok: true });
    }

    if (method === "POST" && sub === "cancel") {
      const reg = db.prepare("SELECT * FROM registrations WHERE event_id = ? AND user_id = ?").get(ev.id, session.user_id);
      if (!reg) return sendError(res, 404, "Ro‘yxatdan o‘tish topilmadi.");
      if (reg.attended) return sendError(res, 400, "Qatnashuv tasdiqlanganidan so‘ng bekor qilib bo‘lmaydi.");
      db.prepare("DELETE FROM registrations WHERE id = ?").run(reg.id);
      const promoted = promoteFromWaitlist(ev);
      return sendJson(res, 200, { ok: true, promoted: Boolean(promoted) });
    }

    if (method === "POST" && sub === "request-doc") {
      const reg = db.prepare("SELECT * FROM registrations WHERE event_id = ? AND user_id = ?").get(ev.id, session.user_id);
      if (!reg) return sendError(res, 404, "Avval tadbirga ro‘yxatdan o‘ting.");
      db.prepare("UPDATE registrations SET needs_document = 1 WHERE id = ?").run(reg.id);
      return sendJson(res, 200, { ok: true });
    }

    if (method === "POST" && sub === "decision") {
      if (session.role !== "admin") return sendError(res, 403, "Faqat mas’ul qaror qabul qila oladi.");
      const { fields } = await parseRequestBody(req, 32 * 1024);
      const decision = fields.decision === "approved" ? "approved" : fields.decision === "rejected" ? "rejected" : "";
      const note = String(fields.note || "").trim().slice(0, 500);
      if (!decision) return sendError(res, 400, "Qaror turi noto‘g‘ri.");
      if (decision === "rejected" && note.length < 5) return sendError(res, 400, "Rad etish sababini kamida 5 belgi bilan yozing.");
      const now = new Date().toISOString();
      db.prepare("UPDATE events SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ? WHERE id = ?")
        .run(decision, note, session.name, now, now, ev.id);
      if (ev.owner_id) {
        notify(ev.owner_id, decision === "approved" ? "success" : "warning",
          decision === "approved" ? "Tadbir arizasi tasdiqlandi!" : "Tadbir arizasi rad etildi",
          decision === "approved" ? `“${ev.title}” tasdiqlandi va umumiy ro‘yxatda e’lon qilindi.` : `“${ev.title}” rad etildi. Sabab: ${note}.`,
          decision === "approved" ? "#manage" : "#registrations");
      }
      return sendJson(res, 200, { ok: true });
    }

    if (method === "GET" && sub === "roster") {
      if (!canManageEvent(session, ev)) return sendError(res, 403, "Ro‘yxatni faqat tashkilotchi, tyutor (muallif) yoki mas’ul ko‘ra oladi.");
      const rows = db.prepare("SELECT * FROM registrations WHERE event_id = ? ORDER BY created_at ASC").all(ev.id).map(r => ({
        id: r.id, name: r.name, studentId: r.student_id, group: r.group_name, university: r.university,
        participantType: r.participant_type, needsDocument: Boolean(r.needs_document),
        teamName: r.team_name, teamMembers: r.team_members, code: r.code, verifyCode: r.verify_code,
        attended: Boolean(r.attended), checkedAt: r.checked_at, aiVerified: Boolean(r.ai_verified), aiConfidence: r.ai_confidence, usedAt: r.used_at
      }));
      const wl = db.prepare(`
        SELECT w.id, w.created_at, w.team_name, u.name, u.id as student_id, u.group_name, u.university
        FROM waitlist w JOIN users u ON u.id = w.user_id WHERE w.event_id = ? ORDER BY w.created_at ASC
      `).all(ev.id);
      return sendJson(res, 200, { registrations: rows, waitlist: wl });
    }

    if (method === "POST" && (sub === "attendance" || sub === "checkin")) {
      if (!canManageEvent(session, ev)) return sendError(res, 403, "Qatnashuvni faqat tashkilotchi yoki mas’ul tasdiqlay oladi.");
      const { fields } = await parseRequestBody(req, 32 * 1024);
      let reg;
      if (sub === "checkin" || fields.ticket) {
        const ticket = String(fields.ticket || "").trim().toUpperCase();
        reg = db.prepare("SELECT * FROM registrations WHERE event_id = ? AND upper(code) = ?").get(ev.id, ticket);
        if (!reg) return sendError(res, 404, "Bu tadbir bo‘yicha bunday chipta kodi topilmadi.");
      } else {
        reg = db.prepare("SELECT * FROM registrations WHERE event_id = ? AND id = ?").get(ev.id, String(fields.registrationId || ""));
        if (!reg) return sendError(res, 404, "Ishtirokchi topilmadi.");
      }
      const present = sub === "checkin" ? true : Boolean(fields.present);
      const checkedAt = present ? new Date().toISOString() : null;
      db.prepare("UPDATE registrations SET attended = ?, checked_at = ? WHERE id = ?").run(present ? 1 : 0, checkedAt, reg.id);
      if (present) {
        notify(reg.user_id, "success", "Qatnashuvingiz tasdiqlandi! (+20 ball)", `“${ev.title}” tadbiridagi ishtirokingiz tasdiqlandi. Endi tadbir rasmini portfelga joylashingiz mumkin.`, "#portfolio");
      }
      return sendJson(res, 200, { ok: true, participant: { name: reg.name, studentId: reg.student_id, group: reg.group_name, code: reg.code, attended: present } });
    }

    if (sub === "order") {
      if (method === "POST") {
        if (session.role !== "admin") return sendError(res, 403, "Faqat mas’ul universitet buyrug‘ini biriktira oladi.");
        const { fields, files } = await parseRequestBody(req, 12 * 1024 * 1024);
        const number = String(fields.number || "").trim();
        const date = String(fields.date || "").trim();
        if (!number || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return sendError(res, 400, "Buyruq raqami va sanasini to‘g‘ri kiriting.");
        const saved = saveUploadedFile("orders", files.file, ["application/pdf"], 10 * 1024 * 1024);
        db.prepare(`
          INSERT INTO orders (event_id, number, date, file_path, file_name, uploaded_by, uploaded_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(event_id) DO UPDATE SET number=excluded.number, date=excluded.date, file_path=excluded.file_path, file_name=excluded.file_name, uploaded_by=excluded.uploaded_by, uploaded_at=excluded.uploaded_at
        `).run(ev.id, number, date, saved.relPath, saved.originalName || `buyruq-${number}.pdf`, session.name, new Date().toISOString());

        const requesters = db.prepare("SELECT user_id FROM registrations WHERE event_id = ? AND needs_document = 1").all(ev.id);
        for (const r of requesters) {
          notify(r.user_id, "success", "Universitet buyrug‘i biriktirildi!", `“${ev.title}” uchun № ${number} buyruq yuklandi. Shaxsiy shtrix-kodli NB PDFni oling.`, "#documents");
        }
        return sendJson(res, 200, { ok: true });
      }
      if (method === "GET") {
        if (session.role !== "admin") return sendError(res, 403, "Asl buyruq PDFni faqat mas’ul yuklab ola oladi.");
        const order = db.prepare("SELECT * FROM orders WHERE event_id = ?").get(ev.id);
        if (!order) return sendError(res, 404, "Buyruq topilmadi.");
        const full = path.join(UPLOADS_DIR, order.file_path);
        if (!fs.existsSync(full)) return sendError(res, 404, "Buyruq fayli topilmadi.");
        res.writeHead(200, { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="Renesans-buyruq-${order.number.replace(/[^a-zA-Z0-9-]/g, "-")}.pdf"`, ...(res._corsHeaders || {}) });
        return fs.createReadStream(full).pipe(res);
      }
    }

    if (method === "GET" && sub === "certificate") {
      const reg = db.prepare("SELECT * FROM registrations WHERE event_id = ? AND user_id = ?").get(ev.id, session.user_id);
      const order = db.prepare("SELECT * FROM orders WHERE event_id = ?").get(ev.id);
      if (!reg || !reg.attended || !reg.needs_document || !order) {
        return sendError(res, 400, "Shaxsiy NB PDF faqat tadbirga borganligi tasdiqlangan va universitet buyrug‘i biriktirilgan talabaga beriladi.");
      }
      const pdfBuf = generateCertificatePdf({
        studentName: reg.name, studentId: reg.student_id, studentGroup: reg.group_name,
        university: reg.university, eventTitle: ev.title, eventDate: ev.date,
        eventTime: ev.time, eventEndTime: ev.end_time, eventLocation: ev.location,
        orderNumber: order.number, orderDate: order.date, verifyCode: reg.verify_code,
        checkedAt: reg.checked_at, ticketCode: reg.code,
        aiVerified: Boolean(reg.ai_verified), aiConfidence: reg.ai_confidence
      });
      res.writeHead(200, { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="NB-${reg.verify_code}.pdf"`, ...(res._corsHeaders || {}) });
      return res.end(pdfBuf);
    }

    if (method === "POST" && sub === "announcements") {
      if (!canManageEvent(session, ev)) return sendError(res, 403, "Faqat tashkilotchi yoki mas’ul e’lon yubora oladi.");
      const { fields } = await parseRequestBody(req, 32 * 1024);
      const title = String(fields.title || "").trim(), body = String(fields.body || "").trim();
      if (title.length < 3 || body.length < 5) return sendError(res, 400, "Sarlavha va matnni to‘liq kiriting.");
      db.prepare("INSERT INTO announcements (id, event_id, author_id, author_name, title, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(uid("ann"), ev.id, session.user_id, session.name, title.slice(0, 120), body.slice(0, 1000), new Date().toISOString());
      const participants = db.prepare("SELECT user_id FROM registrations WHERE event_id = ?").all(ev.id);
      for (const p of participants) {
        if (p.user_id !== session.user_id) notify(p.user_id, "info", `E’lon: ${ev.title}`, `${title} — ${body.slice(0, 140)}`, "#events");
      }
      return sendJson(res, 201, { ok: true, notified: participants.length });
    }

    if (method === "POST" && sub === "comments") {
      const { fields } = await parseRequestBody(req, 32 * 1024);
      const body = String(fields.body || "").trim();
      if (body.length < 2 || body.length > 600) return sendError(res, 400, "Savol yoki izoh 2 dan 600 belgigacha bo‘lsin.");
      db.prepare("INSERT INTO comments (id, event_id, user_id, user_name, user_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(uid("c"), ev.id, session.user_id, session.name, session.role, body, new Date().toISOString());
      if (ev.owner_id && ev.owner_id !== session.user_id) notify(ev.owner_id, "info", `Yangi savol: ${ev.title}`, `${session.name}: ${body.slice(0, 120)}`, "#events");
      return sendJson(res, 201, { ok: true });
    }

    if (method === "POST" && sub === "reviews") {
      const reg = db.prepare("SELECT * FROM registrations WHERE event_id = ? AND user_id = ? AND attended = 1").get(ev.id, session.user_id);
      if (!reg) return sendError(res, 403, "Faqat qatnashuvi tasdiqlangan ishtirokchilar baho bera oladi.");
      const { fields } = await parseRequestBody(req, 32 * 1024);
      const rating = Number(fields.rating), comment = String(fields.comment || "").trim().slice(0, 600);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) return sendError(res, 400, "Baho 1 dan 5 gacha bo‘lishi kerak.");
      db.prepare(`
        INSERT INTO reviews (id, event_id, user_id, user_name, rating, comment, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(event_id, user_id) DO UPDATE SET rating=excluded.rating, comment=excluded.comment, created_at=excluded.created_at
      `).run(uid("rev"), ev.id, session.user_id, session.name, rating, comment, new Date().toISOString());
      return sendJson(res, 201, { ok: true });
    }

    // Portfolio Evidence Upload — NOW WITH AI FACE VERIFICATION + AUTO-SHARING TO GROUP MATES!
    if (method === "POST" && sub === "report") {
      const reg = db.prepare("SELECT * FROM registrations WHERE event_id = ? AND user_id = ? AND attended = 1").get(ev.id, session.user_id);
      if (!reg) return sendError(res, 403, "Avval ushbu tadbirdagi qatnashuvingiz tasdiqlangan bo‘lishi kerak.");
      const { fields, files } = await parseRequestBody(req, 18 * 1024 * 1024);
      const note = String(fields.note || "").trim();
      if (note.length < 15 || note.length > 600) return sendError(res, 400, "Kamida 15 belgili izoh yozing.");
      const saved = saveUploadedFile("evidence", files.file, ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"], 15 * 1024 * 1024);

      let aiVerified = 0;
      let aiConfidence = 0;
      let sharedPhotoId = "";
      let otherMatches = [];

      // If it's an image with AI-detected faces, verify student's own face AND also publish to Event Gallery so classmates in the same photo get discovered by AI!
      if (saved.mime.startsWith("image/") && fields.faces) {
        let facesArr = [];
        try { facesArr = JSON.parse(fields.faces); } catch {}
        const myDesc = parseDescriptor(session.face_descriptor_json);
        if (myDesc && Array.isArray(facesArr)) {
          for (const f of facesArr) {
            const d = parseDescriptor(f?.descriptor);
            if (!d) continue;
            const dist = euclideanDistance(myDesc, d);
            if (dist <= MATCH_THRESHOLD) {
              const conf = distanceToConfidence(dist);
              if (conf > aiConfidence) { aiVerified = 1; aiConfidence = conf; }
            }
          }
        }
        if (Array.isArray(facesArr) && facesArr.length > 0 && fields.shareToGallery !== "false") {
          sharedPhotoId = uid("photo");
          db.prepare(`
            INSERT INTO event_photos (id, event_id, uploader_id, uploader_name, file_path, caption, faces_count, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?)
          `).run(sharedPhotoId, ev.id, session.user_id, session.name, saved.relPath, note.slice(0, 180), new Date().toISOString());
          const idxRes = indexPhotoFaces(sharedPhotoId, ev, facesArr, session.user_id);
          otherMatches = idxRes.matchedUsers.filter(m => m.userId !== session.user_id);
          // Mark uploader's own face as already confirmed in photo_faces
          if (aiVerified) {
            db.prepare("UPDATE photo_faces SET status = 'confirmed' WHERE photo_id = ? AND matched_user_id = ?").run(sharedPhotoId, session.user_id);
          }
        }
      }

      if (aiVerified) {
        db.prepare("UPDATE registrations SET ai_verified = 1, ai_confidence = MAX(ai_confidence, ?), ai_photo_url = ? WHERE id = ?")
          .run(aiConfidence, saved.relPath, reg.id);
      }

      db.prepare(`
        INSERT INTO evidence (id, registration_id, event_id, user_id, mime_type, file_path, note, ai_verified, ai_confidence, source_photo_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(uid("media"), reg.id, ev.id, session.user_id, saved.mime, saved.relPath, note, aiVerified, aiConfidence, sharedPhotoId, new Date().toISOString());

      return sendJson(res, 201, { ok: true, aiVerified: Boolean(aiVerified), aiConfidence, otherMatchesCount: otherMatches.length });
    }
  }

  const photoDelMatch = /^\/api\/photos\/([^/]+)$/.exec(pathname);
  if (method === "DELETE" && photoDelMatch) {
    const pid = decodeURIComponent(photoDelMatch[1]);
    const ph = db.prepare("SELECT * FROM event_photos WHERE id = ?").get(pid);
    if (!ph) return sendError(res, 404, "Rasm topilmadi.");
    if (ph.uploader_id !== session.user_id && session.role !== "admin") return sendError(res, 403, "Ruxsat yo‘q.");
    db.prepare("DELETE FROM event_photos WHERE id = ?").run(pid);
    return sendJson(res, 200, { ok: true });
  }

  const eviMatch = /^\/api\/evidence\/([^/]+)$/.exec(pathname);
  if (method === "DELETE" && eviMatch) {
    const id = decodeURIComponent(eviMatch[1]);
    const item = db.prepare("SELECT * FROM evidence WHERE id = ?").get(id);
    if (!item) return sendError(res, 404, "Hisobot topilmadi.");
    if (item.user_id !== session.user_id && session.role !== "admin") return sendError(res, 403, "Ruxsat yo‘q.");
    db.prepare("DELETE FROM evidence WHERE id = ?").run(id);
    return sendJson(res, 200, { ok: true });
  }

  if (method === "POST" && pathname === "/api/verify") {
    if (!["admin", "tutor"].includes(session.role)) return sendError(res, 403, "NB kodini faqat mas’ul yoki tyutor tekshira oladi.");
    const { fields } = await parseRequestBody(req, 16 * 1024);
    const code = String(fields.code || "").trim().toUpperCase();
    const studentId = String(fields.studentId || "").trim().toUpperCase();
    const row = db.prepare(`
      SELECT r.*, e.title, e.date, e.time, e.end_time, o.number as order_number, o.date as order_date
      FROM registrations r
      JOIN events e ON e.id = r.event_id
      LEFT JOIN orders o ON o.event_id = r.event_id
      WHERE upper(r.verify_code) = ?
    `).get(code);
    if (!row || !row.attended || !row.order_number) {
      return sendError(res, 404, "Bunday tasdiqlangan NB kodi tizimda topilmadi.");
    }
    if (row.student_id.toUpperCase() !== studentId) {
      return sendError(res, 403, `DIQQAT! Bu shtrix-kod boshqa talabaga (${row.student_id}) tegishli — siz kiritgan ${studentId} bilan mos kelmadi!`);
    }
    return sendJson(res, 200, {
      name: row.name, studentId: row.student_id, group: row.group_name, university: row.university,
      title: row.title, date: row.date, time: row.time, endTime: row.end_time,
      number: row.order_number, orderDate: row.order_date,
      aiVerified: Boolean(row.ai_verified), aiConfidence: row.ai_confidence,
      usedAt: row.used_at, redeemedBy: row.redeemed_by
    });
  }

  if (method === "POST" && pathname === "/api/redeem") {
    if (!["admin", "tutor"].includes(session.role)) return sendError(res, 403, "Ruxsat yo‘q.");
    const { fields } = await parseRequestBody(req, 16 * 1024);
    const code = String(fields.code || "").trim().toUpperCase();
    const studentId = String(fields.studentId || "").trim().toUpperCase();
    const row = db.prepare("SELECT * FROM registrations WHERE upper(verify_code) = ? AND upper(student_id) = ?").get(code, studentId);
    if (!row || !row.attended) return sendError(res, 404, "Hujjat topilmadi.");
    if (row.used_at) return sendError(res, 409, "Bu NB hujjati allaqachon 1 marta qabul qilingan — qayta ishlatib bo‘lmaydi!");
    const now = new Date().toISOString();
    db.prepare("UPDATE registrations SET used_at = ?, redeemed_by = ? WHERE id = ?").run(now, session.name, row.id);
    notify(row.user_id, "success", "NB hujjatingiz qabul qilindi", `${session.name} tomonidan ${code} shtrix-kodli NB ko‘chirmasi qabul qilindi.`, "#documents");
    return sendJson(res, 200, { ok: true, usedAt: now });
  }

  return sendError(res, 404, "API manzili topilmadi.");
}

const server = http.createServer(async (req, res) => {
  try {
    res._corsHeaders = corsHeaders(req);
    if (req.method === "OPTIONS") {
      res.writeHead(204, { "Access-Control-Max-Age": "86400", ...res._corsHeaders });
      return res.end();
    }
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
    if (url.pathname.startsWith("/uploads/")) {
      const sub = url.pathname.slice("/uploads/".length);
      if (sub.startsWith("orders/")) return sendError(res, 403, "Buyruq fayllari faqat API orqali yuklanadi.");
      if (serveStaticFile(res, UPLOADS_DIR, sub)) return;
      return sendError(res, 404, "Fayl topilmadi.");
    }
    const target = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (serveStaticFile(res, PUBLIC_DIR, target)) return;
    serveStaticFile(res, PUBLIC_DIR, "index.html");
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) console.error("[Server Error]", err);
    if (!res.headersSent) sendError(res, status, err.message || "Ichki server xatosi yuz berdi.");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Renesans Tadbirlar 2.0 (AI Face + NB + Portfolio) ishga tushdi: http://localhost:${PORT}`);
});
