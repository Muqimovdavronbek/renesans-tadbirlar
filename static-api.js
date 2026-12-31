/* Renesans Tadbirlar 2.0 — Browser-side Static API + PDF 1.4 + AI Face Matching Engine
 * Enables 100% full-featured operation on GitHub Pages (static hosting) with localStorage + IndexedDB persistence,
 * while remaining completely dormant when connected to the real Node.js backend.
 */
"use strict";

window.RenesansStaticAPI = (() => {
  const DB_KEY = "renesans_static_db_v2";
  const SID_KEY = "renesans_static_sid_v2";
  const IDB_NAME = "renesans_static_media_v1";
  const IDB_STORE = "files";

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

  /* ---------------- INDEXEDDB MEDIA STORE ---------------- */
  const mediaCache = new Map();
  let idbPromise = null;

  function openIdb() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise(resolve => {
      if (typeof indexedDB === "undefined") return resolve(null);
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return idbPromise;
  }

  let mediaLoaded = false;
  async function loadAllMedia() {
    if (mediaLoaded) return;
    mediaLoaded = true;
    const idb = await openIdb();
    if (!idb) return;
    await new Promise(resolve => {
      try {
        const tx = idb.transaction(IDB_STORE, "readonly");
        const store = tx.objectStore(IDB_STORE);
        const req = store.openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) {
            mediaCache.set(String(cursor.key), String(cursor.value));
            cursor.continue();
          } else {
            resolve();
          }
        };
        req.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async function putMedia(key, dataUrl) {
    mediaCache.set(key, dataUrl);
    const idb = await openIdb();
    if (!idb) return;
    await new Promise(resolve => {
      try {
        const tx = idb.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(dataUrl, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  function resolveMediaUrl(ref) {
    if (!ref) return "";
    if (ref.startsWith("idb://")) return mediaCache.get(ref) || "";
    return ref;
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Faylni o‘qib bo‘lmadi."));
      reader.readAsDataURL(file);
    });
  }

  async function compressImageIfPossible(file) {
    if (!file || !String(file.type || "").startsWith("image/")) return fileToDataUrl(file);
    try {
      const url = URL.createObjectURL(file);
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => { URL.revokeObjectURL(url); resolve(el); };
        el.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
        el.src = url;
      });
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      return canvas.toDataURL("image/jpeg", 0.82);
    } catch {
      return fileToDataUrl(file);
    }
  }

  async function saveUploadedFile(subdir, file, allowedMimes, maxBytes) {
    if (!file || !(file instanceof Blob) || file.size === 0) throw httpError(400, "Fayl tanlanmagan.");
    if (file.size > maxBytes) throw httpError(400, `Fayl hajmi ${Math.round(maxBytes / 1024 / 1024)} MB dan oshmasligi kerak.`);
    const mime = file.type || (file.name && file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg");
    if (!allowedMimes.includes(mime)) throw httpError(400, "Fayl formati qo‘llab-quvvatlanmaydi.");
    const dataUrl = mime.startsWith("image/") ? await compressImageIfPossible(file) : await fileToDataUrl(file);
    const key = `idb://${subdir}/${Date.now()}-${randHex(6)}`;
    await putMedia(key, dataUrl);
    return { ref: key, mime, originalName: file.name || `${subdir}-file` };
  }

  /* ---------------- HELPERS ---------------- */
  function httpError(status, message) {
    return Object.assign(new Error(message), { status });
  }

  function tashkentDay(offsetDays = 0) {
    const d = new Date(Date.now() + (offsetDays * 24 + 5) * 3600000);
    return d.toISOString().slice(0, 10);
  }

  function randHex(bytes = 6) {
    const arr = new Uint8Array(bytes);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(arr);
    else for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
    return Array.from(arr, b => b.toString(16).padStart(2, "0")).join("");
  }

  function uid(prefix) {
    return `${prefix}-${randHex(6)}`;
  }

  function makeTicketCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const arr = new Uint8Array(6);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(arr);
    else for (let i = 0; i < 6; i++) arr[i] = Math.floor(Math.random() * 256);
    let part = "";
    for (let i = 0; i < 6; i++) part += chars[arr[i] % chars.length];
    return `RNS-${part.slice(0, 3)}-${part.slice(3)}`;
  }

  function makeVerifyCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const arr = new Uint8Array(8);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(arr);
    else for (let i = 0; i < 8; i++) arr[i] = Math.floor(Math.random() * 256);
    let part = "";
    for (let i = 0; i < 8; i++) part += chars[arr[i] % chars.length];
    return `NB26-${part.slice(0, 4)}-${part.slice(4)}`;
  }

  function normalizeSettings(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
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

  /* ---------------- 128-D FACE MATCHING ENGINE ---------------- */
  function parseDescriptor(raw) {
    let arr = raw;
    if (typeof raw === "string") {
      try { arr = JSON.parse(raw); } catch { return null; }
    }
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
    for (let i = 0; i < 128; i++) {
      const d = a[i] - b[i];
      sum += d * d;
    }
    return Math.sqrt(sum);
  }

  function distanceToConfidence(dist) {
    if (dist >= 0.85) return 0;
    return Math.max(0, Math.min(100, Math.round((1 - dist / 0.85) * 100)));
  }

  function findBestUserMatch(faceDescriptor, enrolledUsers) {
    let best = null;
    for (const u of enrolledUsers) {
      if (!u.descriptor) continue;
      const dist = euclideanDistance(faceDescriptor, u.descriptor);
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

  /* ---------------- BROWSER PDF 1.4 + CODE 128B BARCODE ENGINE ---------------- */
  const CODE128_PATTERNS = [
    "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
    "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
    "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
    "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
    "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
    "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
    "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
    "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
    "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
    "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
    "114131","311141","411131","211412","211214","211232","2331112"
  ];

  function sanitizePdfText(value) {
    return String(value ?? "")
      .replace(/[\u2018\u2019\u02BB\u02BC`]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/\u2116/g, "No.")
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
  }

  function wrapText(text, maxChars = 64) {
    const words = sanitizePdfText(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const word of words) {
      if ((line + " " + word).trim().length > maxChars) {
        if (line) lines.push(line);
        line = word;
      } else {
        line = (line ? line + " " : "") + word;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : ["-"];
  }

  function encodeCode128B(value) {
    const clean = String(value).replace(/[^\x20-\x7E]/g, "").slice(0, 48) || "RNS-NB";
    const codes = [104];
    let checksum = 104;
    for (let i = 0; i < clean.length; i++) {
      const code = clean.charCodeAt(i) - 32;
      codes.push(code);
      checksum += code * (i + 1);
    }
    codes.push(checksum % 103);
    codes.push(106);
    return codes.map(c => CODE128_PATTERNS[c]).join("");
  }

  function drawBarcodeOps(code, startX, startY, moduleWidth = 1.35, height = 42) {
    const pattern = encodeCode128B(code);
    let x = startX;
    const ops = ["0.08 0.14 0.27 rg"];
    for (let i = 0; i < pattern.length; i++) {
      const w = Number(pattern[i]) * moduleWidth;
      if (i % 2 === 0) ops.push(`${x.toFixed(2)} ${startY.toFixed(2)} ${w.toFixed(2)} ${height.toFixed(2)} re f`);
      x += w;
    }
    return ops.join("\n");
  }

  function buildSinglePagePdfBlob(streamContent) {
    const enc = new TextEncoder();
    const streamBytes = enc.encode(streamContent).length;
    const objects = [
      "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
      "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
      "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
      "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
      `6 0 obj\n<< /Length ${streamBytes} >>\nstream\n${streamContent}\nendstream\nendobj\n`
    ];
    const header = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]);
    const chunks = [header];
    let pos = header.length;
    const offsets = [0];
    for (const obj of objects) {
      offsets.push(pos);
      const b = enc.encode(obj);
      chunks.push(b);
      pos += b.length;
    }
    const xrefPos = pos;
    let tail = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++) tail += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    tail += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
    chunks.push(enc.encode(tail));
    return new Blob(chunks, { type: "application/pdf" });
  }

  function generateCertificatePdfBlob({
    studentName, studentId, studentGroup, university, eventTitle, eventDate, eventTime, eventEndTime,
    eventLocation, orderNumber, orderDate, verifyCode, checkedAt, ticketCode, aiVerified = false, aiConfidence = 0
  }) {
    const ops = [];
    ops.push("0.96 0.97 0.99 rg 36 36 523 770 re f");
    ops.push("1 1 1 rg 46 46 503 750 re f");
    ops.push("0.14 0.33 0.83 RG 1.8 w 46 46 503 750 re S");
    ops.push("0.10 0.23 0.58 rg 46 690 503 106 re f");
    ops.push("1 1 1 rg");
    ops.push("BT /F2 18 Tf 72 758 Td (RENESANS TADBIRLAR PLATFORMASI) Tj ET");
    ops.push("0.78 0.87 1 rg");
    ops.push("BT /F1 11 Tf 72 736 Td (SHAXSIY DARSDAN OZOD QILISH (NB) KO'CHIRMASI - BOSHQA SHAXSGA O'TMAYDI) Tj ET");
    ops.push(`BT /F1 9.5 Tf 72 714 Td (${sanitizePdfText(university)}) Tj ET`);
    ops.push("0.91 0.94 1 rg 72 622 451 50 re f");
    ops.push("0.14 0.33 0.83 RG 0.8 w 72 622 451 50 re S");
    ops.push("0.14 0.33 0.83 rg");
    ops.push(`BT /F2 11 Tf 88 652 Td (ASOS: UNIVERSITET BUYRUG'I No. ${sanitizePdfText(orderNumber)}  |  SANA: ${sanitizePdfText(orderDate)}) Tj ET`);
    ops.push("0.22 0.29 0.42 rg");
    ops.push(`BT /F1 9.5 Tf 88 634 Td (Shaxsiy NB kod: ${sanitizePdfText(verifyCode)}   |   Chipta: ${sanitizePdfText(ticketCode)}) Tj ET`);

    let y = 592;
    const drawRow = (label, val) => {
      ops.push("0.40 0.46 0.58 rg");
      ops.push(`BT /F2 9 Tf 72 ${y} Td (${sanitizePdfText(label).toUpperCase()}) Tj ET`);
      ops.push("0.09 0.14 0.27 rg");
      const lines = wrapText(val, 56);
      lines.forEach((line, idx) => ops.push(`BT /F1 11 Tf 205 ${y - idx * 15} Td (${line}) Tj ET`));
      y -= Math.max(24, lines.length * 15 + 9);
      ops.push(`0.88 0.91 0.96 RG 0.6 w 72 ${y + 10} m 523 ${y + 10} l S`);
    };

    ops.push("0.10 0.23 0.58 rg");
    ops.push(`BT /F2 12 Tf 72 ${y} Td (ISHTIROKCHI VA TADBIR TASDIG'I) Tj ET`);
    y -= 24;
    drawRow("Talaba F.I.Sh.", studentName);
    drawRow("Talaba IDsi", `${studentId} (Faqat shu ID egasi uchun amal qiladi)`);
    drawRow("Guruh / Yo'nalish", studentGroup || "-");
    drawRow("Universitet", university);
    drawRow("Tadbir nomi", eventTitle);
    drawRow("Sana va vaqt", `${eventDate}  |  ${eventTime} - ${eventEndTime} (Toshkent vaqti)`);
    drawRow("O'tkazilgan joy", eventLocation);
    drawRow("Qatnashuv tasdig'i", checkedAt ? `QR/Mas'ul tasdiqlagan (${checkedAt.slice(0, 16).replace("T", " ")})` : "Tasdiqlangan");
    drawRow("AI Yuz tasdig'i", aiVerified ? `AI foto isboti tasdiqlangan (${aiConfidence || 90}% moslik)` : "QR Check-in orqali tasdiqlangan");

    y -= 8;
    ops.push("0.96 0.98 0.96 rg 72 " + (y - 44) + " 451 54 re f");
    ops.push("0.06 0.48 0.38 RG 0.8 w 72 " + (y - 44) + " 451 54 re S");
    ops.push("0.06 0.44 0.35 rg");
    ops.push(`BT /F2 9.5 Tf 86 ${y - 8} Td (BIR MARTALIK SHAXSIY SHTRIX-KODLI HUJJAT) Tj ET`);
    ops.push("0.20 0.27 0.36 rg");
    ops.push(`BT /F1 8.6 Tf 86 ${y - 23} Td (Ushbu shtrix-kod faqat ${sanitizePdfText(studentId)} IDli talabaga bog'langan. Boshqa talaba foydalana olmaydi.) Tj ET`);
    ops.push(`BT /F1 8.6 Tf 86 ${y - 36} Td (Ustoz/dekanat shtrix-kodni skanerlab tizimda 1 marta qabul qilgach, kod avtomatik yopiladi.) Tj ET`);

    const barY = 122;
    ops.push("0.14 0.33 0.83 rg");
    ops.push(`BT /F2 9.5 Tf 72 ${barY + 54} Td (SHAXSIY TEKSHIRUV SHTRIX KODI (CODE 128)) Tj ET`);
    ops.push(drawBarcodeOps(verifyCode, 72, barY, 1.35, 42));
    ops.push("0.09 0.14 0.27 rg");
    ops.push(`BT /F2 11 Tf 72 ${barY - 15} Td (${sanitizePdfText(verifyCode)}   |   ID: ${sanitizePdfText(studentId)}) Tj ET`);
    ops.push("0.40 0.46 0.58 rg");
    ops.push(`BT /F1 8.5 Tf 72 68 Td (Renesans Tadbirlar 2.0  |  AI Yuz + QR + Shtrix-kodli himoya tizimi) Tj ET`);
    return buildSinglePagePdfBlob(ops.join("\n"));
  }

  function generateAnnualPortfolioPdfBlob({
    studentName, studentId, studentGroup, university, year, totalPoints, level,
    events, evidenceCount, aiVerifiedPhotos, portfolioCode
  }) {
    const ops = [];
    ops.push("0.96 0.97 0.99 rg 36 36 523 770 re f");
    ops.push("1 1 1 rg 46 46 503 750 re f");
    ops.push("0.14 0.33 0.83 RG 1.8 w 46 46 503 750 re S");
    ops.push("0.10 0.23 0.58 rg 46 694 503 102 re f");
    ops.push("1 1 1 rg");
    ops.push(`BT /F2 18 Tf 72 760 Td (YILLIK IJTIMOIY FAOLLIK PORTFELI - ${sanitizePdfText(year)}) Tj ET`);
    ops.push("0.78 0.87 1 rg");
    ops.push("BT /F1 11 Tf 72 738 Td (RENESANS TADBIRLAR 2.0  |  TASDIQLANGAN IJTIMOIY FAOLLIK HISOBOTI) Tj ET");
    ops.push(`BT /F1 9.5 Tf 72 716 Td (${sanitizePdfText(university)}) Tj ET`);

    ops.push("0.94 0.96 1 rg 72 612 451 64 re f");
    ops.push("0.14 0.33 0.83 RG 0.8 w 72 612 451 64 re S");
    ops.push("0.09 0.14 0.27 rg");
    ops.push(`BT /F2 13 Tf 88 654 Td (${sanitizePdfText(studentName)}   (${sanitizePdfText(studentId)})) Tj ET`);
    ops.push("0.28 0.36 0.50 rg");
    ops.push(`BT /F1 10 Tf 88 636 Td (Guruh: ${sanitizePdfText(studentGroup || "-")}   |   Daraja: ${sanitizePdfText(level)}   |   Jami ball: ${totalPoints} ball) Tj ET`);
    ops.push(`BT /F1 9.5 Tf 88 620 Td (Tasdiqlangan tadbirlar: ${events.length} ta   |   Foto/video isbotlar: ${evidenceCount} ta   |   AI yuz tasdiqlagan: ${aiVerifiedPhotos} ta) Tj ET`);

    let y = 582;
    ops.push("0.10 0.23 0.58 rg");
    ops.push(`BT /F2 11.5 Tf 72 ${y} Td (TASDIQLANGAN TADBIRLAR RO'YXATI (${sanitizePdfText(year)}-YIL)) Tj ET`);
    y -= 22;
    ops.push(`0.93 0.95 0.98 rg 72 ${y - 6} 451 20 re f`);
    ops.push("0.35 0.42 0.55 rg");
    ops.push(`BT /F2 8.5 Tf 80 ${y} Td (#   SANA         TADBIR NOMI                                       ISBOT HOLATI) Tj ET`);
    y -= 22;

    events.slice(0, 14).forEach((ev, idx) => {
      const titleShort = sanitizePdfText(ev.title).slice(0, 40);
      const proof = ev.aiVerified ? "QR + AI Yuz" : "QR Tasdiqlangan";
      ops.push("0.09 0.14 0.27 rg");
      ops.push(`BT /F1 9.5 Tf 80 ${y} Td (${idx + 1}.  ${sanitizePdfText(ev.date)}   ${titleShort}) Tj ET`);
      ops.push("0.06 0.48 0.38 rg");
      ops.push(`BT /F2 8.8 Tf 415 ${y} Td (${proof}) Tj ET`);
      y -= 20;
      ops.push(`0.90 0.92 0.96 RG 0.5 w 72 ${y + 12} m 523 ${y + 12} l S`);
    });
    if (events.length === 0) {
      ops.push("0.40 0.46 0.58 rg");
      ops.push(`BT /F1 10 Tf 80 ${y} Td (Bu yil uchun tasdiqlangan tadbirlar hali qayd etilmagan.) Tj ET`);
    }

    const barY = 122;
    ops.push("0.14 0.33 0.83 rg");
    ops.push(`BT /F2 9.5 Tf 72 ${barY + 54} Td (PORTFEL HAQIQIYLIK SHTRIX KODI) Tj ET`);
    ops.push(drawBarcodeOps(portfolioCode, 72, barY, 1.35, 42));
    ops.push("0.09 0.14 0.27 rg");
    ops.push(`BT /F2 10.5 Tf 72 ${barY - 15} Td (${sanitizePdfText(portfolioCode)}   |   Ijtimoiy faollik indeksi: ${totalPoints} ball) Tj ET`);
    ops.push("0.40 0.46 0.58 rg");
    ops.push(`BT /F1 8.5 Tf 72 68 Td (Renesans Tadbirlar 2.0  |  Yillik ijtimoiy faollik rasmiy hisoboti) Tj ET`);
    return buildSinglePagePdfBlob(ops.join("\n"));
  }

  function buildIcsBlob(ev) {
    const dtStart = `${ev.date.replace(/-/g, "")}T${ev.time.replace(":", "")}00`;
    const dtEnd = `${ev.date.replace(/-/g, "")}T${ev.end_time.replace(":", "")}00`;
    const esc = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
    const txt = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Renesans Tadbirlar//UZ", "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT", `UID:${ev.id}@renesans-tadbir.uz`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART;TZID=Asia/Tashkent:${dtStart}`, `DTEND;TZID=Asia/Tashkent:${dtEnd}`,
      `SUMMARY:${esc(ev.title)}`, `DESCRIPTION:${esc(ev.description)}`, `LOCATION:${esc(ev.location + ", " + ev.university)}`,
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    return new Blob([txt], { type: "text/calendar;charset=utf-8" });
  }

  /* ---------------- SEED DATABASE ---------------- */
  function createSeedDb() {
    const now = new Date().toISOString();
    const submitted = tashkentDay(-12) + "T10:00:00+05:00";
    const mkUser = (id, login, name, role, group_name, university, telegram = "", bio = "") => ({
      id, login, password: "Renesans2026!", name, role, kind: role, group_name, university, telegram, bio,
      settings: { ...DEFAULT_SETTINGS }, face_photo_url: "", face_descriptor_json: "", face_enrolled_at: "",
      requested_role: "", created_at: now
    });

    const users = [
      mkUser("ADM-2026-01", "admin", "Dilnoza Alimova", "admin", "Yoshlar bilan ishlash bo‘limi", UNIVERSITIES[0], "@dilnoza_renesans", "Universitet tadbirlar va hujjatlar mas’uli."),
      mkUser("TUT-2026-01", "tutor", "Jasur Toshmatov", "tutor", "Axborot texnologiyalari kafedrasi", UNIVERSITIES[0], "@jasur_tutor", "1- va 2-kurs guruhlari tyutori."),
      mkUser("ORG-2026-01", "organizer", "Madina Rustamova", "organizer", "Renesans IT klubi", UNIVERSITIES[0], "@madina_itclub", "Talabalar IT klubi koordinatori."),
      mkUser("ST-2026-001", "student", "Azizbek Karimov", "student", "KI-21", UNIVERSITIES[0], "@azizbek_dev", "Sun’iy intellekt va hackathon ishqibozi."),
      mkUser("ST-2026-002", "sardor", "Sardorbek Xolmatov", "student", "DI-22", UNIVERSITIES[0], "@sardor_x"),
      mkUser("ST-2026-003", "nilufar", "Nilufar Saidova", "student", "MK-23", UNIVERSITIES[0], "@nilufar_s"),
      mkUser("ST-2026-004", "bekzod", "Bekzod Yo‘ldoshev", "student", "AT-201", UNIVERSITIES[1], "@bekzod_tuit"),
      mkUser("ST-2026-005", "sevinch", "Sevinch Abdullayeva", "student", "PM-19", UNIVERSITIES[2], "@sevinch_nuu"),
      mkUser("ST-2026-006", "javohir", "Javohir Qodirov", "student", "IQ-24", UNIVERSITIES[3], "@javohir_tsue"),
      mkUser("ST-2026-007", "malika", "Malika Tursunova", "student", "KI-21", UNIVERSITIES[0], "@malika_t"),
      mkUser("ST-2026-008", "shohruh", "Shohruh Mirzayev", "student", "DI-22", UNIVERSITIES[0], "@shohruh_m"),
      mkUser("ST-2026-009", "gulnoza", "Gulnoza Rahmonova", "student", "AT-202", UNIVERSITIES[1], "@gulnoza_r")
    ];

    const mkEvent = (id, title, category, date, time, end_time, location, university, scope, capacity, order_needed, team_enabled, team_max_size, target_groups, description, organizer, organizer_type, owner_id, status, review_note, reviewed_by, reviewed_at, cover_url, subAt) => ({
      id, title, category, date, time, end_time, location, university, scope, capacity,
      order_needed: Boolean(order_needed), team_enabled: Boolean(team_enabled), team_max_size, target_groups,
      description, organizer, organizer_type, owner_id, status, review_note, reviewed_by, reviewed_at,
      cover_url, submitted_at: subAt, updated_at: now
    });

    const events = [
      mkEvent("e1", "Renesans Hackathon 2026", "tech", tashkentDay(2), "09:00", "18:00", "Innovatsiyalar markazi, 1-qavat", UNIVERSITIES[0], "inter", 60, 1, 1, 4, "KI-21, DI-22, AT-201",
        "G‘oyangizni ishlaydigan loyihaga aylantiring! Turli universitetlardan kelgan talabalar bilan jamoa tuzing, haqiqiy muammolarga raqamli yechim yarating va loyihangizni mentorlar oldida himoya qiling.\n\nYo‘nalishlar: ta’lim texnologiyalari, sun’iy intellekt va ijtimoiy loyihalar. Jamoaviy (4 kishigacha) yoki yakka qatnashish mumkin.",
        "Renesans IT klubi", "Tashkilotchi", "ORG-2026-01", "approved", "A’lo tashabbus! Barcha texnik jihozlar tasdiqlandi.", "Dilnoza Alimova", tashkentDay(-10) + "T14:00:00+05:00", "assets/hackathon.webp", submitted),
      mkEvent("e2", "Zakovat: bilimlar maydoni", "culture", tashkentDay(-4), "15:00", "17:00", "Bosh bino, majlislar zali", UNIVERSITIES[0], "internal", 50, 1, 1, 6, "KI-21, DI-22, MK-23",
        "Bilim, mantiq va jamoaviy fikrlash bir maydonda! Do‘stlaringiz bilan qatnashing, yangi insonlar bilan tanishing va bilimlaringizni sinovdan o‘tkazing.\n\nHar bir jamoa 6 nafargacha ishtirokchidan iborat bo‘lishi mumkin.",
        "Renesans Zakovat klubi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-9) + "T11:00:00+05:00", "assets/quiz.webp", submitted),
      mkEvent("e3", "Sun’iy intellekt: bugun va ertaga", "science", tashkentDay(-2), "10:00", "12:00", "Konferensiyalar zali, A bino", UNIVERSITIES[1], "inter", 80, 1, 0, 1, "Barcha guruhlar",
        "Sun’iy intellekt ta’lim va kasblarni qanday o‘zgartirmoqda? Mutaxassislar bilan ochiq muloqot, amaliy misollar va talabalar uchun savol-javob sessiyasi.",
        "Jasur Toshmatov", "Tyutor", "TUT-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-8) + "T12:00:00+05:00", "assets/science.webp", submitted),
      mkEvent("e4", "Yashil kampus — birga ekamiz", "volunteer", tashkentDay(3), "10:00", "13:00", "Universitet bog‘i", UNIVERSITIES[0], "internal", 40, 0, 0, 1, "1- va 2-kurslar",
        "Kampusimizni yanada yashil qilamiz! Daraxt ekish, hududni obodonlashtirish va tabiatga mehr ulashish uchun birlashamiz.",
        "Renesans volontyorlar jamoasi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-7) + "T10:00:00+05:00", "assets/volunteers.webp", submitted),
      mkEvent("e5", "Kampus kubogi: shaxmat", "sport", tashkentDay(4), "14:00", "17:00", "Talabalar sport markazi", UNIVERSITIES[2], "inter", 6, 0, 0, 1, "Barcha guruhlar",
        "Universitetlararo shaxmat turnirida kuchingizni sinab ko‘ring. Joylar soni cheklangan — band bo‘lsa kutish ro‘yxatiga yozilishingiz mumkin.",
        "Universitet sport klubi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-6) + "T16:00:00+05:00", "assets/chess.webp", submitted),
      mkEvent("e6", "Musiqa va ilhom oqshomi", "culture", tashkentDay(5), "17:00", "19:30", "Madaniyat saroyi, katta sahna", UNIVERSITIES[0], "internal", 120, 0, 0, 1, "Barcha fakultetlar",
        "Jonli musiqa, she’riyat va talabalarning ijodiy chiqishlari. Kundalik darslardan so‘ng hamjamiyatimiz bilan iliq oqshomni birga o‘tkazing.",
        "Talabalar ijodiy kengashi", "Tashkilotchi", "ORG-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-5) + "T15:00:00+05:00", "assets/music.webp", submitted),
      mkEvent("e7", "IT karyera: birinchi qadam", "tech", tashkentDay(7), "11:00", "13:00", "Karyera markazi, 204-xona", UNIVERSITIES[3], "inter", 50, 1, 0, 1, "3- va 4-kurslar",
        "Birinchi amaliyot, kuchli CV/portfolio va texnik suhbatga tayyorgarlik haqida amaliy uchrashuv.",
        "Jasur Toshmatov", "Tyutor", "TUT-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-4) + "T09:00:00+05:00", "assets/hackathon.webp", submitted),
      mkEvent("e8", "Ilmiy g‘oyalar forumi", "science", tashkentDay(9), "09:00", "14:00", "Ilmiy kutubxona, 2-qavat", UNIVERSITIES[2], "inter", 90, 1, 1, 3, "Magistratura va bakalavr",
        "Talabalar ilmiy loyihalari taqdimoti, ustozlardan maslahat va hamkorlik uchun yangi imkoniyatlar.",
        "Yosh olimlar kengashi", "Ustoz", "TUT-2026-01", "approved", "", "Dilnoza Alimova", tashkentDay(-3) + "T13:00:00+05:00", "assets/science.webp", submitted),
      mkEvent("p1", "Talabalar startap kuni", "tech", tashkentDay(11), "10:00", "16:00", "Innovatsiyalar markazi, 2-qavat", UNIVERSITIES[0], "inter", 80, 1, 1, 4, "KI-21, DI-22",
        "Talabalar o‘z startap g‘oyalarini investorlar va mentorlar oldida taqdim etadi. Prototip namoyishi va grant imkoniyati.",
        "Madina Rustamova", "Tashkilotchi", "ORG-2026-01", "pending", "", "", "", "assets/hackathon.webp", tashkentDay(-1) + "T11:30:00+05:00"),
      mkEvent("p2", "Kitobxonlar uchrashuvi (Tyutor arizasi)", "culture", tashkentDay(13), "15:00", "17:00", "Universitet kutubxonasi", UNIVERSITIES[0], "internal", 35, 1, 0, 1, "KI-21, KI-22, MK-23",
        "Tyutor tashabbusi: talabalar bilan o‘qilgan eng yaxshi badiiy va ilmiy-ommabop kitoblar muhokamasi hamda kitob almashish tadbiri.",
        "Jasur Toshmatov", "Tyutor", "TUT-2026-01", "pending", "", "", "", "assets/quiz.webp", tashkentDay(-1) + "T16:15:00+05:00")
    ];

    const mkReg = (id, event_id, user_id, name, group_name, university, needs_document, team_name, team_members, code, verify_code, attended, checked_at, created_at) => ({
      id, event_id, user_id, name, student_id: user_id, group_name, university, participant_type: "Talaba",
      needs_document: Boolean(needs_document), team_name, team_members, code, verify_code,
      attended: Boolean(attended), checked_at, ai_verified: false, ai_confidence: 0, ai_photo_url: "",
      used_at: null, redeemed_by: null, created_at
    });

    const registrations = [
      mkReg("r-1", "e2", "ST-2026-001", "Azizbek Karimov", "KI-21", UNIVERSITIES[0], 1, "Renesans Ziyolilari", "Sardorbek X., Malika T.", "RNS-ZKV-101", "NB26-ZKV1-0001", 1, tashkentDay(-4) + "T15:05:00+05:00", tashkentDay(-8) + "T10:00:00+05:00"),
      mkReg("r-2", "e3", "ST-2026-001", "Azizbek Karimov", "KI-21", UNIVERSITIES[0], 1, "", "", "RNS-AIS-102", "NB26-AIS2-0002", 1, tashkentDay(-2) + "T10:08:00+05:00", tashkentDay(-7) + "T12:00:00+05:00"),
      mkReg("r-3", "e1", "ST-2026-001", "Azizbek Karimov", "KI-21", UNIVERSITIES[0], 1, "NeuralUz", "Azizbek K., Sardorbek X., Malika T.", "RNS-HCK-103", "NB26-HCK3-0003", 0, null, tashkentDay(-3) + "T09:15:00+05:00"),
      mkReg("r-4", "e1", "ST-2026-002", "Sardorbek Xolmatov", "DI-22", UNIVERSITIES[0], 1, "NeuralUz", "Azizbek K., Malika T.", "RNS-HCK-104", "NB26-HCK4-0004", 0, null, tashkentDay(-3) + "T09:20:00+05:00"),
      mkReg("r-5", "e1", "ST-2026-004", "Bekzod Yo‘ldoshev", "AT-201", UNIVERSITIES[1], 1, "CodeStorm", "Bekzod Y., Gulnoza R.", "RNS-HCK-105", "NB26-HCK5-0005", 0, null, tashkentDay(-3) + "T11:40:00+05:00"),
      mkReg("r-6", "e1", "ST-2026-005", "Sevinch Abdullayeva", "PM-19", UNIVERSITIES[2], 0, "EduPulse", "Sevinch A.", "RNS-HCK-106", "NB26-HCK6-0006", 0, null, tashkentDay(-2) + "T14:10:00+05:00"),
      mkReg("r-7", "e1", "ST-2026-007", "Malika Tursunova", "KI-21", UNIVERSITIES[0], 1, "NeuralUz", "Azizbek K., Sardorbek X.", "RNS-HCK-107", "NB26-HCK7-0007", 0, null, tashkentDay(-2) + "T16:00:00+05:00"),
      mkReg("r-8", "e2", "ST-2026-002", "Sardorbek Xolmatov", "DI-22", UNIVERSITIES[0], 1, "Renesans Ziyolilari", "", "RNS-ZKV-108", "NB26-ZKV8-0008", 1, tashkentDay(-4) + "T15:06:00+05:00", tashkentDay(-8) + "T11:00:00+05:00"),
      mkReg("r-9", "e2", "ST-2026-003", "Nilufar Saidova", "MK-23", UNIVERSITIES[0], 0, "Intellekt", "", "RNS-ZKV-109", "NB26-ZKV9-0009", 1, tashkentDay(-4) + "T15:09:00+05:00", tashkentDay(-8) + "T11:30:00+05:00"),
      mkReg("r-10", "e2", "ST-2026-007", "Malika Tursunova", "KI-21", UNIVERSITIES[0], 1, "Renesans Ziyolilari", "", "RNS-ZKV-110", "NB26-ZKV0-0010", 1, tashkentDay(-4) + "T15:11:00+05:00", tashkentDay(-8) + "T12:00:00+05:00"),
      mkReg("r-11", "e3", "ST-2026-004", "Bekzod Yo‘ldoshev", "AT-201", UNIVERSITIES[1], 1, "", "", "RNS-AIS-111", "NB26-AIS1-0011", 1, tashkentDay(-2) + "T10:12:00+05:00", tashkentDay(-7) + "T14:00:00+05:00"),
      mkReg("r-12", "e3", "ST-2026-009", "Gulnoza Rahmonova", "AT-202", UNIVERSITIES[1], 0, "", "", "RNS-AIS-112", "NB26-AIS2-0012", 1, tashkentDay(-2) + "T10:15:00+05:00", tashkentDay(-7) + "T15:00:00+05:00"),
      mkReg("r-13", "e5", "ST-2026-002", "Sardorbek Xolmatov", "DI-22", UNIVERSITIES[0], 0, "", "", "RNS-CHS-201", "NB26-CHS1-0201", 0, null, tashkentDay(-4) + "T10:00:00+05:00"),
      mkReg("r-14", "e5", "ST-2026-003", "Nilufar Saidova", "MK-23", UNIVERSITIES[0], 0, "", "", "RNS-CHS-202", "NB26-CHS2-0202", 0, null, tashkentDay(-4) + "T10:10:00+05:00"),
      mkReg("r-15", "e5", "ST-2026-004", "Bekzod Yo‘ldoshev", "AT-201", UNIVERSITIES[1], 0, "", "", "RNS-CHS-203", "NB26-CHS3-0203", 0, null, tashkentDay(-4) + "T10:20:00+05:00"),
      mkReg("r-16", "e5", "ST-2026-005", "Sevinch Abdullayeva", "PM-19", UNIVERSITIES[2], 0, "", "", "RNS-CHS-204", "NB26-CHS4-0204", 0, null, tashkentDay(-4) + "T10:30:00+05:00"),
      mkReg("r-17", "e5", "ST-2026-006", "Javohir Qodirov", "IQ-24", UNIVERSITIES[3], 0, "", "", "RNS-CHS-205", "NB26-CHS5-0205", 0, null, tashkentDay(-4) + "T10:40:00+05:00"),
      mkReg("r-18", "e5", "ST-2026-008", "Shohruh Mirzayev", "DI-22", UNIVERSITIES[0], 0, "", "", "RNS-CHS-206", "NB26-CHS6-0206", 0, null, tashkentDay(-4) + "T10:50:00+05:00"),
      mkReg("r-19", "e4", "ST-2026-003", "Nilufar Saidova", "MK-23", UNIVERSITIES[0], 0, "", "", "RNS-VOL-301", "NB26-VOL1-0301", 0, null, tashkentDay(-2) + "T09:00:00+05:00"),
      mkReg("r-20", "e4", "ST-2026-007", "Malika Tursunova", "KI-21", UNIVERSITIES[0], 0, "", "", "RNS-VOL-302", "NB26-VOL2-0302", 0, null, tashkentDay(-2) + "T09:30:00+05:00"),
      mkReg("r-21", "e6", "ST-2026-002", "Sardorbek Xolmatov", "DI-22", UNIVERSITIES[0], 0, "", "", "RNS-MUS-401", "NB26-MUS1-0401", 0, null, tashkentDay(-1) + "T14:00:00+05:00"),
      mkReg("r-22", "e7", "ST-2026-006", "Javohir Qodirov", "IQ-24", UNIVERSITIES[3], 1, "", "", "RNS-KAR-501", "NB26-KAR1-0501", 0, null, tashkentDay(-1) + "T15:00:00+05:00")
    ];

    const orders = {
      e2: {
        event_id: "e2", number: "142-T", date: tashkentDay(-5), file_ref: "",
        file_name: "Renesans-buyruq-142-T.pdf", uploaded_by: "Dilnoza Alimova", uploaded_at: tashkentDay(-5) + "T16:30:00+05:00"
      }
    };

    return {
      users,
      events,
      registrations,
      waitlist: [],
      orders,
      evidence: [],
      event_photos: [],
      photo_faces: [],
      saved_events: [
        { user_id: "ST-2026-001", event_id: "e4", created_at: now },
        { user_id: "ST-2026-001", event_id: "e6", created_at: now }
      ],
      comments: [
        { id: "c-1", event_id: "e1", user_id: "ST-2026-004", user_name: "Bekzod Yo‘ldoshev", user_role: "student", body: "Salom! Jamoa 3 kishidan iborat bo‘lsa ham qatnashsa bo‘ladimi?", created_at: tashkentDay(-2) + "T12:15:00+05:00" },
        { id: "c-2", event_id: "e1", user_id: "ORG-2026-01", user_name: "Madina Rustamova", user_role: "organizer", body: "Albatta! 2 dan 4 nafargacha bo‘lgan jamoalar bemalol ro‘yxatdan o‘tishi mumkin.", created_at: tashkentDay(-2) + "T12:40:00+05:00" }
      ],
      reviews: [
        { id: "rev-1", event_id: "e2", user_id: "ST-2026-002", user_name: "Sardorbek Xolmatov", rating: 5, comment: "Savollar juda mantiqiy va qiziqarli tuzilgan, tashkilotchilarga rahmat!", created_at: tashkentDay(-3) + "T18:00:00+05:00" },
        { id: "rev-2", event_id: "e2", user_id: "ST-2026-003", user_name: "Nilufar Saidova", rating: 5, comment: "Ajoyib muhit bo‘ldi, keyingi turini kutamiz.", created_at: tashkentDay(-3) + "T19:20:00+05:00" },
        { id: "rev-3", event_id: "e3", user_id: "ST-2026-004", user_name: "Bekzod Yo‘ldoshev", rating: 4, comment: "Amaliy AI misollari juda foydali bo‘ldi.", created_at: tashkentDay(-1) + "T14:00:00+05:00" }
      ],
      announcements: [
        { id: "ann-1", event_id: "e1", author_id: "ORG-2026-01", author_name: "Madina Rustamova", title: "Ro‘yxatdan o‘tish va AI Fotogalereya eslatmasi", body: "Tadbirda suratga tushing! Rasmlaringizni umumiy galereyaga yuklasangiz, AI boshqa do‘stlaringizni ham avtomatik topib portfeliga qo‘shadi.", created_at: tashkentDay(-1) + "T17:00:00+05:00" }
      ],
      notifications: [
        { id: "n-1", user_id: "ST-2026-001", kind: "success", title: "Shaxsiy NB PDF tayyor!", body: "“Zakovat: bilimlar maydoni” uchun № 142-T buyruq biriktirildi. Shtrix-kodli shaxsiy PDFni yuklab oling.", link: "#documents", is_read: false, created_at: tashkentDay(-3) + "T16:40:00+05:00" },
        { id: "n-2", user_id: "ST-2026-001", kind: "info", title: "Siz tushgan rasmlarni topishni yoqing!", body: "“Rasmlar” bo‘limida o‘z suratingizni qo‘shing — boshqalar yuklagan tadbir rasmlaridan siz tushgan rasmlar avtomatik topiladi.", link: "#gallery", is_read: false, created_at: tashkentDay(-1) + "T17:01:00+05:00" },
        { id: "n-3", user_id: "ADM-2026-01", kind: "warning", title: "2 ta yangi tadbir arizasi kutmoqda", body: "Tyutor va tashkilotchi yuborgan 2 ta ariza ko‘rib chiqish navbatida.", link: "#review", is_read: false, created_at: tashkentDay(-1) + "T16:20:00+05:00" },
        { id: "n-4", user_id: "ORG-2026-01", kind: "success", title: "Tadbir tasdiqlandi", body: "“Renesans Hackathon 2026” tadbiringiz e’lon qilindi.", link: "#manage", is_read: false, created_at: tashkentDay(-10) + "T14:05:00+05:00" }
      ]
    };
  }

  let dbMem = null;

  function loadDb() {
    if (dbMem) return dbMem;
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.events)) {
          dbMem = parsed;
          return dbMem;
        }
      }
    } catch {}
    dbMem = createSeedDb();
    saveDb();
    return dbMem;
  }

  function saveDb() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(dbMem)); } catch {}
  }

  function getSessionUser(db) {
    try {
      const uidVal = localStorage.getItem(SID_KEY);
      if (!uidVal) return null;
      return db.users.find(u => u.id === uidVal) || null;
    } catch {
      return null;
    }
  }

  function setSessionUserId(userId) {
    try {
      if (userId) localStorage.setItem(SID_KEY, userId);
      else localStorage.removeItem(SID_KEY);
    } catch {}
  }

  function notify(db, userId, kind, title, body, link = "#events") {
    db.notifications.unshift({
      id: uid("n"), user_id: userId, kind, title, body, link, is_read: false, created_at: new Date().toISOString()
    });
  }

  function canManageEvent(user, ev) {
    if (!user || !ev) return false;
    return user.role === "admin" || ev.owner_id === user.id;
  }

  function computeLeaderboard(db) {
    return db.users
      .filter(u => ["student", "organizer", "tutor"].includes(u.role))
      .map(u => {
        const attendedCount = db.registrations.filter(r => r.user_id === u.id && r.attended).length;
        const evidenceCount = db.evidence.filter(e => e.user_id === u.id).length;
        const aiEvidenceCount = db.evidence.filter(e => e.user_id === u.id && e.ai_verified).length;
        const organizedCount = db.events.filter(e => e.owner_id === u.id && e.status === "approved").length;
        const reviewCount = db.reviews.filter(r => r.user_id === u.id).length;
        const points = attendedCount * 20 + evidenceCount * 15 + aiEvidenceCount * 5 + organizedCount * 30 + reviewCount * 5;
        let level = "Boshlovchi";
        if (points >= 120) level = "Kampus Yulduzi";
        else if (points >= 70) level = "Faol Lider";
        else if (points >= 35) level = "Faol Ishtirokchi";
        else if (points >= 15) level = "Ilk Qadam";
        return {
          id: u.id, name: u.name, group: u.group_name, university: u.university, role: u.role,
          attendedCount, evidenceCount, aiEvidenceCount, organizedCount, reviewCount, points, level
        };
      })
      .sort((a, b) => b.points - a.points || b.attendedCount - a.attendedCount)
      .slice(0, 20);
  }

  function computeAnalytics(db, user) {
    const approved = db.events.filter(e => e.status === "approved");
    const pending = db.events.filter(e => e.status === "pending");
    const totalRegs = db.registrations.length;
    const totalAttended = db.registrations.filter(r => r.attended).length;
    const attendanceRate = totalRegs ? Math.round((totalAttended / totalRegs) * 100) : 0;
    const docRequests = db.registrations.filter(r => r.needs_document).length;
    const aiFacesMatched = db.photo_faces.filter(f => f.status === "ai_matched" || f.status === "confirmed").length;

    const byCategory = {};
    for (const c of ["tech", "science", "culture", "sport", "volunteer"]) byCategory[c] = { events: 0, registrations: 0 };
    const evCat = new Map();
    for (const e of approved) {
      evCat.set(e.id, e.category);
      if (byCategory[e.category]) byCategory[e.category].events++;
    }
    for (const r of db.registrations) {
      const cat = evCat.get(r.event_id);
      if (cat && byCategory[cat]) byCategory[cat].registrations++;
    }

    const byUniversity = {};
    for (const u of UNIVERSITIES) byUniversity[u] = { events: 0, participants: 0 };
    for (const e of approved) {
      if (!byUniversity[e.university]) byUniversity[e.university] = { events: 0, participants: 0 };
      byUniversity[e.university].events++;
    }
    for (const r of db.registrations) {
      if (!byUniversity[r.university]) byUniversity[r.university] = { events: 0, participants: 0 };
      byUniversity[r.university].participants++;
    }

    const topEvents = approved.map(e => {
      const er = db.registrations.filter(r => r.event_id === e.id);
      const att = er.filter(r => r.attended).length;
      const wl = db.waitlist.filter(w => w.event_id === e.id).length;
      return {
        id: e.id, title: e.title, category: e.category, date: e.date, capacity: e.capacity,
        registered: er.length, attended: att, waitlist: wl,
        fillRate: Math.min(100, Math.round((er.length / Math.max(1, e.capacity)) * 100))
      };
    }).sort((a, b) => b.registered - a.registered).slice(0, 6);

    return {
      summary: {
        totalEvents: approved.length, pendingProposals: pending.length, totalRegistrations: totalRegs,
        totalAttended, attendanceRate, waitlistTotal: db.waitlist.length, docRequests,
        ordersAttached: Object.keys(db.orders).length, galleryPhotos: db.event_photos.length, aiFacesMatched
      },
      byCategory, byUniversity, topEvents,
      scope: user?.role === "admin" ? "all" : "public"
    };
  }

  function buildStatePayload(db, sessionUser) {
    const user = sessionUser ? {
      id: sessionUser.id, login: sessionUser.login, name: sessionUser.name, role: sessionUser.role,
      kind: sessionUser.kind, group: sessionUser.group_name, university: sessionUser.university,
      telegram: sessionUser.telegram, bio: sessionUser.bio,
      faceEnrolled: Boolean(sessionUser.face_descriptor_json),
      facePhotoUrl: resolveMediaUrl(sessionUser.face_photo_url),
      faceEnrolledAt: sessionUser.face_enrolled_at || "",
      requestedRole: sessionUser.requested_role || ""
    } : null;

    const visibleEvents = (user && user.role === "admin"
      ? db.events
      : user
        ? db.events.filter(e => e.status === "approved" || e.owner_id === user.id)
        : db.events.filter(e => e.status === "approved")
    ).slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    const events = visibleEvents.map(row => {
      const regCount = db.registrations.filter(r => r.event_id === row.id).length;
      const wlCount = db.waitlist.filter(w => w.event_id === row.id).length;
      const photosCount = db.event_photos.filter(p => p.event_id === row.id).length;
      const revs = db.reviews.filter(r => r.event_id === row.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
      const ratingCount = revs.length;
      const ratingAvg = ratingCount ? Number((revs.reduce((s, r) => s + r.rating, 0) / ratingCount).toFixed(1)) : 0;
      const comments = db.comments.filter(c => c.event_id === row.id).sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map(c => ({ id: c.id, userId: c.user_id, userName: c.user_name, userRole: c.user_role, body: c.body, createdAt: c.created_at }));
      const announcements = db.announcements.filter(a => a.event_id === row.id).sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(a => ({ id: a.id, authorName: a.author_name, title: a.title, body: a.body, createdAt: a.created_at }));
      return {
        id: row.id, title: row.title, category: row.category, date: row.date, time: row.time, endTime: row.end_time,
        location: row.location, university: row.university, scope: row.scope, capacity: row.capacity,
        participants: regCount, waitlistCount: wlCount, photosCount,
        orderNeeded: Boolean(row.order_needed), teamEnabled: Boolean(row.team_enabled),
        teamMaxSize: row.team_max_size, targetGroups: row.target_groups || "", description: row.description,
        organizer: row.organizer, organizerType: row.organizer_type, ownerId: row.owner_id, status: row.status,
        reviewNote: row.review_note, reviewedBy: row.reviewed_by, reviewedAt: row.reviewed_at,
        coverUrl: resolveMediaUrl(row.cover_url), submittedAt: row.submitted_at,
        ratingAvg, ratingCount,
        reviews: revs.map(r => ({ id: r.id, userId: r.user_id, userName: r.user_name, rating: r.rating, comment: r.comment, createdAt: r.created_at })),
        comments, announcements
      };
    });

    const orders = {};
    for (const [eid, o] of Object.entries(db.orders)) {
      orders[eid] = { number: o.number, date: o.date, fileName: o.file_name, uploadedBy: o.uploaded_by, uploadedAt: o.uploaded_at };
    }

    const approvedMap = new Map(db.events.filter(e => e.status === "approved").map(e => [e.id, e]));
    const userMap = new Map(db.users.map(u => [u.id, u]));
    const gallery = db.event_photos
      .filter(p => approvedMap.has(p.event_id))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 60)
      .map(p => {
        const ev = approvedMap.get(p.event_id);
        const faces = db.photo_faces.filter(pf => pf.photo_id === p.id).map(pf => {
          const matched = pf.matched_user_id ? userMap.get(pf.matched_user_id) : null;
          return {
            id: pf.id, box: pf.box, matchedUserId: pf.matched_user_id,
            matchedName: pf.status === "confirmed" || pf.matched_user_id === user?.id ? (matched?.name || null) : null,
            confidence: pf.confidence, status: pf.status
          };
        });
        return {
          id: p.id, eventId: p.event_id, eventTitle: ev.title, eventDate: ev.date,
          uploaderId: p.uploader_id, uploaderName: p.uploader_name, url: resolveMediaUrl(p.file_ref),
          caption: p.caption, facesCount: p.faces_count, faces, createdAt: p.created_at
        };
      });

    let registrations = [], myWaitlist = [], evidence = [], savedEventIds = [], notifications = [], aiMatches = [];
    let settings = { ...DEFAULT_SETTINGS };

    if (user) {
      settings = normalizeSettings(sessionUser.settings);
      registrations = db.registrations.filter(r => r.user_id === user.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(r => ({
          id: r.id, eventId: r.event_id, name: r.name, studentId: r.student_id, group: r.group_name,
          university: r.university, participantType: r.participant_type, needsDocument: Boolean(r.needs_document),
          teamName: r.team_name, teamMembers: r.team_members, code: r.code, verifyCode: r.verify_code,
          attended: Boolean(r.attended), checkedAt: r.checked_at,
          aiVerified: Boolean(r.ai_verified), aiConfidence: r.ai_confidence, aiPhotoUrl: resolveMediaUrl(r.ai_photo_url),
          usedAt: r.used_at, createdAt: r.created_at
        }));

      myWaitlist = db.waitlist.filter(w => w.user_id === user.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map(w => {
          const pos = db.waitlist.filter(x => x.event_id === w.event_id && x.created_at <= w.created_at).length;
          return { id: w.id, eventId: w.event_id, position: pos, needsDocument: Boolean(w.needs_document), teamName: w.team_name, createdAt: w.created_at };
        });

      evidence = db.evidence.filter(ev => ev.user_id === user.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(ev => ({
          id: ev.id, registrationId: ev.registration_id, eventId: ev.event_id, type: ev.mime_type,
          url: resolveMediaUrl(ev.file_ref), note: ev.note,
          aiVerified: Boolean(ev.ai_verified), aiConfidence: ev.ai_confidence, sourcePhotoId: ev.source_photo_id,
          createdAt: ev.created_at
        }));

      const photoMap = new Map(db.event_photos.map(p => [p.id, p]));
      const evAllMap = new Map(db.events.map(e => [e.id, e]));
      aiMatches = db.photo_faces
        .filter(pf => pf.matched_user_id === user.id && (pf.status === "ai_matched" || pf.status === "confirmed") && photoMap.has(pf.photo_id) && evAllMap.has(pf.event_id))
        .sort((a, b) => (a.status === "ai_matched" ? 0 : 1) - (b.status === "ai_matched" ? 0 : 1) || b.created_at.localeCompare(a.created_at))
        .map(pf => {
          const ph = photoMap.get(pf.photo_id);
          const ev = evAllMap.get(pf.event_id);
          return {
            faceId: pf.id, photoId: pf.photo_id, eventId: pf.event_id,
            eventTitle: ev.title, eventDate: ev.date, uploaderName: ph.uploader_name, caption: ph.caption,
            url: resolveMediaUrl(ph.file_ref), box: pf.box, confidence: pf.confidence, status: pf.status, createdAt: pf.created_at
          };
        });

      savedEventIds = db.saved_events.filter(s => s.user_id === user.id).map(s => s.event_id);
      notifications = db.notifications.filter(n => n.user_id === user.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 30)
        .map(n => ({ id: n.id, kind: n.kind, title: n.title, body: n.body, link: n.link, isRead: Boolean(n.is_read), createdAt: n.created_at }));
    }

    return {
      authenticated: Boolean(user),
      csrf: "static-csrf",
      profile: user,
      role: user?.role || "guest",
      settings,
      universities: UNIVERSITIES,
      events, registrations, waitlist: myWaitlist, orders, evidence, gallery, aiMatches,
      savedEventIds, notifications,
      leaderboard: computeLeaderboard(db),
      analytics: computeAnalytics(db, user)
    };
  }

  function extractBody(body) {
    const fields = {};
    const files = {};
    if (body instanceof FormData) {
      for (const [k, v] of body.entries()) {
        if (v instanceof File || v instanceof Blob) files[k] = v;
        else fields[k] = v;
      }
    } else if (body && typeof body === "object") {
      Object.assign(fields, body);
    }
    return { fields, files };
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

    if (title.length < 5 || title.length > 120) throw httpError(400, "Tadbir nomi 5 dan 120 belgigacha bo‘lishi kerak.");
    if (!VALID_CATEGORIES.has(category)) throw httpError(400, "Noto‘g‘ri tadbir yo‘nalishi.");
    if (description.length < 20 || description.length > 4000) throw httpError(400, "Tavsif kamida 20 belgidan iborat bo‘lsin.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw httpError(400, "Sana formati noto‘g‘ri.");
    if (!/^\d{2}:\d{2}$/.test(time) || !/^\d{2}:\d{2}$/.test(endTime)) throw httpError(400, "Vaqt formati noto‘g‘ri.");
    if (endTime <= time) throw httpError(400, "Tugash vaqti boshlanish vaqtidan keyin bo‘lishi kerak.");
    if (!isEdit) {
      const startMs = new Date(`${date}T${time}:00+05:00`).getTime();
      if (!Number.isFinite(startMs) || startMs <= Date.now() - 60000) throw httpError(400, "Tadbir uchun kelajakdagi sana va vaqtni tanlang.");
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000) throw httpError(400, "Ishtirokchilar soni 1 dan 10000 gacha bo‘lishi kerak.");
    if (location.length < 3 || location.length > 150) throw httpError(400, "Manzilni to‘liq kiriting.");
    if (organizer.length < 3 || organizer.length > 100) throw httpError(400, "Tashkilotchi nomini kiriting.");
    if (!UNIVERSITIES.includes(university)) throw httpError(400, "Universitet ro‘yxatdan tanlanishi kerak.");
    return { title, category, scope, description, date, time, endTime, university, location, organizer, organizerType, targetGroups, capacity, orderNeeded, teamEnabled, teamMaxSize };
  }

  function rescanPhotosForUser(db, userId, userDescriptor) {
    let matchedCount = 0;
    for (const f of db.photo_faces) {
      if ((f.status !== "unmatched" && f.status !== "ai_matched") || f.matched_user_id === userId) continue;
      const desc = parseDescriptor(f.descriptor);
      if (!desc) continue;
      const dist = euclideanDistance(userDescriptor, desc);
      if (dist <= MATCH_THRESHOLD) {
        const conf = distanceToConfidence(dist);
        if (f.status === "unmatched" || conf > f.confidence) {
          f.matched_user_id = userId;
          f.confidence = conf;
          f.status = "ai_matched";
          matchedCount++;
        }
      }
    }
    if (matchedCount > 0) {
      notify(db, userId, "success", `Siz tushgan ${matchedCount} ta rasm topildi!`,
        "Boshqalar yuklagan tadbir rasmlari ichidan siz tushgan rasmlar aniqlandi. «Rasmlar → Siz tushgan rasmlar» bo‘limida tasdiqlab portfelga qo‘shing.", "#gallery");
    }
    return matchedCount;
  }

  function indexPhotoFaces(db, photoId, ev, rawFaces, uploaderId) {
    let facesArr = [];
    if (typeof rawFaces === "string" && rawFaces.trim()) {
      try { facesArr = JSON.parse(rawFaces); } catch {}
    } else if (Array.isArray(rawFaces)) facesArr = rawFaces;
    if (!Array.isArray(facesArr)) facesArr = [];

    const enrolled = db.users
      .filter(u => u.face_descriptor_json)
      .map(u => ({ id: u.id, name: u.name, descriptor: parseDescriptor(u.face_descriptor_json) }))
      .filter(u => u.descriptor);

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
        matchedUserId = best.userId;
        confidence = best.confidence;
        status = "ai_matched";
        matchedUsers.push({ userId: best.userId, userName: best.userName, confidence });
        if (best.userId !== uploaderId) {
          notify(db, best.userId, "success", `«${ev.title}» tadbirida siz tushgan rasm topildi!`,
            `Boshqa ishtirokchi yuklagan guruh rasmida siz aniqlandingiz (${confidence}% moslik). «Rasmlar → Siz tushgan rasmlar» bo‘limida tasdiqlab portfelga qo‘shing.`, "#gallery");
        }
      }
      db.photo_faces.push({
        id: uid("face"), photo_id: photoId, event_id: ev.id, box,
        descriptor: Array.from(desc), matched_user_id: matchedUserId, confidence, status, created_at: now
      });
    }
    const ph = db.event_photos.find(p => p.id === photoId);
    if (ph) ph.faces_count = validFaces;
    return { validFaces, matchedUsers };
  }

  function promoteFromWaitlist(db, ev) {
    const idx = db.waitlist.findIndex(w => w.event_id === ev.id);
    if (idx === -1) return null;
    const [next] = db.waitlist.splice(idx, 1);
    const user = db.users.find(u => u.id === next.user_id);
    if (!user) return null;
    const code = makeTicketCode();
    const kindLabels = { student: "Talaba", organizer: "Tashkilotchi", tutor: "Tyutor", teacher: "Ustoz", admin: "Mas’ul" };
    db.registrations.push({
      id: uid("r"), event_id: ev.id, user_id: user.id, name: user.name, student_id: user.id,
      group_name: user.group_name, university: user.university, participant_type: kindLabels[user.kind] || "Talaba",
      needs_document: Boolean(next.needs_document), team_name: next.team_name || "", team_members: next.team_members || "",
      code, verify_code: makeVerifyCode(), attended: false, checked_at: null,
      ai_verified: false, ai_confidence: 0, ai_photo_url: "", used_at: null, redeemed_by: null, created_at: new Date().toISOString()
    });
    notify(db, user.id, "success", "Kutish ro‘yxatidan joy ochildi!", `“${ev.title}” tadbirida joy ochildi va siz avtomatik ro‘yxatga olindingiz! Chipta: ${code}`, "#registrations");
    return { userId: user.id, name: user.name, code };
  }

  function dataUrlToBlob(dataUrl) {
    const [meta, b64] = dataUrl.split(",");
    const mime = /data:([^;]+)/.exec(meta || "")?.[1] || "application/octet-stream";
    const bin = atob(b64 || "");
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  /* ---------------- MAIN REQUEST ROUTER ---------------- */
  async function handle(rawPath, options = {}) {
    await loadAllMedia();
    const db = loadDb();
    const url = new URL(rawPath, "https://renesans.local");
    const pathname = url.pathname;
    const method = (options.method || (options.body === undefined ? "GET" : "POST")).toUpperCase();
    const { fields, files } = extractBody(options.body);
    const session = getSessionUser(db);

    if (method === "GET" && (pathname === "/api/state" || pathname === "/api/bootstrap")) {
      return buildStatePayload(db, session);
    }

    if (method === "POST" && pathname === "/api/auth/login") {
      const login = String(fields.login || "").trim().toLowerCase();
      const password = String(fields.password || "");
      if (!login || !password) throw httpError(400, "ID/login va parolni kiriting.");
      const user = db.users.find(u => u.login.toLowerCase() === login || u.id.toLowerCase() === login);
      if (!user || user.password !== password) throw httpError(401, "Login/ID yoki parol noto‘g‘ri.");
      setSessionUserId(user.id);
      return { ok: true, userId: user.id };
    }

    if (method === "POST" && pathname === "/api/auth/register") {
      const name = String(fields.name || "").trim();
      const login = String(fields.login || "").trim().toLowerCase();
      const password = String(fields.password || "");
      const group = String(fields.group || "").trim();
      const university = String(fields.university || UNIVERSITIES[0]).trim();
      const requestedRole = ["tutor", "organizer"].includes(fields.requestedRole) ? fields.requestedRole : "";

      if (name.length < 3 || name.length > 80) throw httpError(400, "Ism va familiyangizni to‘liq kiriting.");
      if (!/^[a-z0-9._-]{3,32}$/.test(login)) throw httpError(400, "Login 3–32 ta lotin harfi, raqam yoki . _ - dan iborat bo‘lsin.");
      if (password.length < 6) throw httpError(400, "Parol kamida 6 belgidan iborat bo‘lsin.");
      if (!UNIVERSITIES.includes(university)) throw httpError(400, "Universitetni tanlang.");
      if (!group) throw httpError(400, "Guruh yoki kafedra nomini kiriting.");
      if (db.users.some(u => u.login.toLowerCase() === login)) throw httpError(409, "Bu login allaqachon band.");

      const userId = `ST-2026-${String(Math.floor(100 + Math.random() * 899))}`;
      db.users.push({
        id: userId, login, password, name, role: "student", kind: "student", group_name: group, university,
        telegram: String(fields.telegram || "").trim(), bio: "", settings: { ...DEFAULT_SETTINGS },
        face_photo_url: "", face_descriptor_json: "", face_enrolled_at: "", requested_role: requestedRole,
        created_at: new Date().toISOString()
      });
      notify(db, userId, "success", "Renesans platformasiga xush kelibsiz!",
        requestedRole
          ? `Hisobingiz yaratildi (ID: ${userId}). ${requestedRole === "tutor" ? "Tyutor" : "Tashkilotchi"} roli so‘rovingiz mas’ulga yuborildi.`
          : `Hisobingiz yaratildi (ID: ${userId}). «Rasmlar» bo‘limida o‘z suratingizni qo‘shing!`, "#gallery");
      if (requestedRole) {
        for (const a of db.users.filter(u => u.role === "admin")) {
          notify(db, a.id, "warning", "Yangi rol so‘rovi", `${name} (${userId}) ${requestedRole === "tutor" ? "Tyutor" : "Tashkilotchi"} rolini so‘radi.`, "#review");
        }
      }
      saveDb();
      setSessionUserId(userId);
      return { ok: true, userId };
    }

    if (method === "POST" && pathname === "/api/auth/logout") {
      setSessionUserId(null);
      return { ok: true };
    }

    const icsMatch = /^\/api\/events\/([^/]+)\/ics$/.exec(pathname);
    if (method === "GET" && icsMatch) {
      const ev = db.events.find(e => e.id === decodeURIComponent(icsMatch[1]) && e.status === "approved");
      if (!ev) throw httpError(404, "Tadbir topilmadi.");
      return buildIcsBlob(ev);
    }

    if (!session) throw httpError(401, "Davom etish uchun hisobingizga kiring.");

    if (method === "POST" && pathname === "/api/auth/change-password") {
      const cur = String(fields.currentPassword || "");
      const next = String(fields.newPassword || "");
      if (session.password !== cur) throw httpError(400, "Joriy parol noto‘g‘ri.");
      if (next.length < 6) throw httpError(400, "Yangi parol kamida 6 belgidan iborat bo‘lsin.");
      session.password = next;
      saveDb();
      return { ok: true };
    }

    if (method === "GET" && pathname === "/api/admin/users") {
      if (session.role !== "admin") throw httpError(403, "Faqat universitet mas’uli foydalanuvchilarni boshqara oladi.");
      const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
      const rows = db.users
        .filter(u => !q || u.id.toLowerCase().includes(q) || u.name.toLowerCase().includes(q) || u.login.toLowerCase().includes(q) || u.group_name.toLowerCase().includes(q))
        .sort((a, b) => (a.requested_role ? 0 : 1) - (b.requested_role ? 0 : 1) || b.created_at.localeCompare(a.created_at))
        .slice(0, 100)
        .map(u => ({
          id: u.id, login: u.login, name: u.name, role: u.role, group_name: u.group_name,
          university: u.university, requested_role: u.requested_role, face_enrolled_at: u.face_enrolled_at, created_at: u.created_at
        }));
      return { users: rows };
    }

    if (method === "POST" && pathname === "/api/admin/users") {
      if (session.role !== "admin") throw httpError(403, "Ruxsat yo‘q.");
      const name = String(fields.name || "").trim();
      const login = String(fields.login || "").trim().toLowerCase();
      const password = String(fields.password || "");
      const role = ["student", "organizer", "tutor", "admin"].includes(fields.role) ? fields.role : "student";
      const group = String(fields.group || "").trim();
      const university = String(fields.university || UNIVERSITIES[0]).trim();
      const customId = String(fields.id || "").trim().toUpperCase();
      if (name.length < 3) throw httpError(400, "Ism va familiyani kiriting.");
      if (!/^[a-z0-9._-]{3,32}$/.test(login)) throw httpError(400, "Login formati noto‘g‘ri.");
      if (password.length < 6) throw httpError(400, "Parol kamida 6 belgidan iborat bo‘lsin.");
      if (db.users.some(u => u.login.toLowerCase() === login)) throw httpError(409, "Bu login allaqachon band.");
      const prefix = role === "admin" ? "ADM" : role === "tutor" ? "TUT" : role === "organizer" ? "ORG" : "ST";
      const userId = customId || `${prefix}-2026-${String(Math.floor(100 + Math.random() * 899))}`;
      if (db.users.some(u => u.id === userId)) throw httpError(409, "Bu Universitet IDsi allaqachon mavjud.");
      db.users.push({
        id: userId, login, password, name, role, kind: role, group_name: group, university,
        telegram: "", bio: "", settings: { ...DEFAULT_SETTINGS }, face_photo_url: "", face_descriptor_json: "",
        face_enrolled_at: "", requested_role: "", created_at: new Date().toISOString()
      });
      saveDb();
      return { ok: true, id: userId };
    }

    const adminRoleMatch = /^\/api\/admin\/users\/([^/]+)\/role$/.exec(pathname);
    if (method === "PATCH" && adminRoleMatch) {
      if (session.role !== "admin") throw httpError(403, "Faqat mas’ul rol o‘zgartira oladi.");
      const targetId = decodeURIComponent(adminRoleMatch[1]);
      if (targetId === session.id) throw httpError(400, "O‘zingizning mas’ul rolingizni o‘zgartira olmaysiz.");
      const nextRole = ["student", "organizer", "tutor", "admin"].includes(fields.role) ? fields.role : "";
      if (!nextRole) throw httpError(400, "Noto‘g‘ri rol.");
      const target = db.users.find(u => u.id === targetId);
      if (!target) throw httpError(404, "Foydalanuvchi topilmadi.");
      target.role = nextRole; target.kind = nextRole; target.requested_role = "";
      const labels = { student: "Talaba", organizer: "Tashkilotchi", tutor: "Tyutor", admin: "Mas’ul" };
      notify(db, targetId, "success", "Rolingiz yangilandi!", `Universitet mas’uli sizga «${labels[nextRole]}» huquqini berdi.`, "#events");
      saveDb();
      return { ok: true };
    }

    if (method === "POST" && pathname === "/api/face/enroll") {
      const descriptor = parseDescriptor(fields.descriptor);
      if (!descriptor) throw httpError(400, "AI yuz vektori (128-D) topilmadi. Yuzingiz aniq ko‘ringan rasm tanlang.");
      const saved = await saveUploadedFile("faces", files.photo, ["image/jpeg", "image/png", "image/webp"], 8 * 1024 * 1024);
      session.face_photo_url = saved.ref;
      session.face_descriptor_json = JSON.stringify(Array.from(descriptor));
      session.face_enrolled_at = new Date().toISOString();
      const matchedCount = rescanPhotosForUser(db, session.id, descriptor);
      saveDb();
      return { ok: true, facePhotoUrl: resolveMediaUrl(saved.ref), matchedCount };
    }

    if (method === "POST" && pathname === "/api/face/rescan") {
      const desc = parseDescriptor(session.face_descriptor_json);
      if (!desc) throw httpError(400, "Avval yuz etaloningizni ro‘yxatdan o‘tkazing.");
      const matchedCount = rescanPhotosForUser(db, session.id, desc);
      saveDb();
      return { ok: true, matchedCount };
    }

    if (method === "DELETE" && pathname === "/api/face/enroll") {
      session.face_photo_url = ""; session.face_descriptor_json = ""; session.face_enrolled_at = "";
      for (const pf of db.photo_faces) {
        if (pf.matched_user_id === session.id && pf.status === "ai_matched") {
          pf.matched_user_id = null; pf.confidence = 0; pf.status = "unmatched";
        }
      }
      saveDb();
      return { ok: true };
    }

    const faceActionMatch = /^\/api\/face\/matches\/([^/]+)\/(confirm|reject)$/.exec(pathname);
    if (method === "POST" && faceActionMatch) {
      const faceId = decodeURIComponent(faceActionMatch[1]);
      const action = faceActionMatch[2];
      const pf = db.photo_faces.find(f => f.id === faceId && f.matched_user_id === session.id);
      if (!pf) throw httpError(404, "AI yuz mosligi topilmadi.");
      if (action === "reject") {
        pf.status = "rejected"; pf.matched_user_id = null; pf.confidence = 0;
        saveDb();
        return { ok: true, status: "rejected" };
      }
      const ph = db.event_photos.find(p => p.id === pf.photo_id);
      if (!ph) throw httpError(404, "Rasm topilmadi.");
      pf.status = "confirmed";
      let reg = db.registrations.find(r => r.event_id === pf.event_id && r.user_id === session.id);
      const now = new Date().toISOString();
      if (!reg) {
        const kindLabels = { student: "Talaba", organizer: "Tashkilotchi", tutor: "Tyutor", teacher: "Ustoz", admin: "Mas’ul" };
        reg = {
          id: uid("r"), event_id: pf.event_id, user_id: session.id, name: session.name, student_id: session.id,
          group_name: session.group_name, university: session.university, participant_type: kindLabels[session.kind] || "Talaba",
          needs_document: false, team_name: "", team_members: "", code: makeTicketCode(), verify_code: makeVerifyCode(),
          attended: true, checked_at: now, ai_verified: true, ai_confidence: pf.confidence, ai_photo_url: ph.file_ref,
          used_at: null, redeemed_by: null, created_at: now
        };
        db.registrations.push(reg);
      } else {
        reg.ai_verified = true;
        reg.ai_confidence = Math.max(reg.ai_confidence || 0, pf.confidence);
        reg.ai_photo_url = ph.file_ref;
        reg.attended = true;
        if (!reg.checked_at) reg.checked_at = now;
      }
      if (!db.evidence.some(e => e.user_id === session.id && e.source_photo_id === pf.photo_id)) {
        const note = `AI yuz tanish orqali tasdiqlangan (${pf.confidence}% moslik) — ${ph.uploader_name} yuklagan tadbir rasmidan olindi.${ph.caption ? " " + ph.caption : ""}`;
        db.evidence.push({
          id: uid("media"), registration_id: reg.id, event_id: pf.event_id, user_id: session.id,
          mime_type: "image/jpeg", file_ref: ph.file_ref, note, ai_verified: true, ai_confidence: pf.confidence,
          source_photo_id: pf.photo_id, created_at: now
        });
      }
      saveDb();
      return { ok: true, status: "confirmed" };
    }

    if (method === "GET" && pathname === "/api/portfolio/pdf") {
      const year = String(url.searchParams.get("year") || tashkentDay().slice(0, 4)).slice(0, 4);
      const evMap = new Map(db.events.map(e => [e.id, e]));
      const rows = db.registrations
        .filter(r => r.user_id === session.id && r.attended && evMap.get(r.event_id)?.date.startsWith(`${year}-`))
        .map(r => ({ title: evMap.get(r.event_id).title, date: evMap.get(r.event_id).date, aiVerified: Boolean(r.ai_verified) }))
        .sort((a, b) => b.date.localeCompare(a.date));
      const eviRows = db.evidence.filter(e => e.user_id === session.id && evMap.get(e.event_id)?.date.startsWith(`${year}-`));
      const board = computeLeaderboard(db);
      const me = board.find(b => b.id === session.id) || { points: rows.length * 20 + eviRows.length * 15, level: "Faol Ishtirokchi" };
      const portfolioCode = `PORT-${year}-${session.id.replace(/[^A-Z0-9]/g, "")}`;
      return generateAnnualPortfolioPdfBlob({
        studentName: session.name, studentId: session.id, studentGroup: session.group_name,
        university: session.university, year, totalPoints: me.points, level: me.level,
        events: rows, evidenceCount: eviRows.length,
        aiVerifiedPhotos: eviRows.filter(x => x.ai_verified).length, portfolioCode
      });
    }

    if (method === "GET" && pathname === "/api/attendance-check") {
      if (!["admin", "tutor", "organizer"].includes(session.role)) throw httpError(403, "Talaba davomatini faqat tyutor, tashkilotchi yoki mas’ul tekshira oladi.");
      const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
      const evMap = new Map(db.events.map(e => [e.id, e]));
      const students = db.users
        .filter(u => u.role === "student" && (!q || u.id.toLowerCase().includes(q) || u.name.toLowerCase().includes(q) || u.group_name.toLowerCase().includes(q)))
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 20)
        .map(st => {
          const regs = db.registrations.filter(r => r.user_id === st.id && evMap.has(r.event_id))
            .sort((a, b) => evMap.get(b.event_id).date.localeCompare(evMap.get(a.event_id).date));
          const photos = db.evidence.filter(e => e.user_id === st.id).length;
          return {
            id: st.id, name: st.name, group: st.group_name, university: st.university,
            hasFaceId: Boolean(st.face_photo_url), photosCount: photos,
            attendedTotal: regs.filter(r => r.attended).length, registeredTotal: regs.length,
            records: regs.map(r => {
              const ev = evMap.get(r.event_id);
              return {
                eventId: r.event_id, eventTitle: ev.title, date: ev.date, time: `${ev.time} – ${ev.end_time}`,
                ticketCode: r.code, verifyCode: r.verify_code, attended: Boolean(r.attended), checkedAt: r.checked_at,
                aiVerified: Boolean(r.ai_verified), aiConfidence: r.ai_confidence, needsDocument: Boolean(r.needs_document),
                orderNumber: db.orders[r.event_id]?.number || "", nbUsedAt: r.used_at
              };
            })
          };
        });
      return { students };
    }

    if (method === "PATCH" && pathname === "/api/profile") {
      const nextSettings = fields.settings ? normalizeSettings({ ...normalizeSettings(session.settings), ...fields.settings }) : normalizeSettings(session.settings);
      const name = fields.name !== undefined ? String(fields.name).trim() : session.name;
      const group = fields.group !== undefined ? String(fields.group).trim() : session.group_name;
      const university = fields.university !== undefined ? String(fields.university).trim() : session.university;
      const telegram = fields.telegram !== undefined ? String(fields.telegram).trim().slice(0, 50) : session.telegram;
      const bio = fields.bio !== undefined ? String(fields.bio).trim().slice(0, 300) : session.bio;
      if (name.length < 3 || name.length > 80) throw httpError(400, "Ism va familiya kamida 3 belgidan iborat bo‘lsin.");
      if (!UNIVERSITIES.includes(university)) throw httpError(400, "Universitetni ro‘yxatdan tanlang.");
      session.name = name; session.group_name = group; session.university = university;
      session.telegram = telegram; session.bio = bio; session.settings = nextSettings;
      saveDb();
      return { ok: true, settings: nextSettings };
    }

    if (method === "POST" && pathname === "/api/notifications/read") {
      for (const n of db.notifications) if (n.user_id === session.id) n.is_read = true;
      saveDb();
      return { ok: true };
    }

    if (method === "POST" && pathname === "/api/events") {
      const v = validateEventPayload(fields, false);
      let coverUrl = "";
      if (files.cover && files.cover.size > 0) {
        const saved = await saveUploadedFile("covers", files.cover, ["image/jpeg", "image/png", "image/webp"], 5 * 1024 * 1024);
        coverUrl = saved.ref;
      }
      const id = uid("e");
      const status = session.role === "admin" ? "approved" : "pending";
      const now = new Date().toISOString();
      db.events.push({
        id, title: v.title, category: v.category, date: v.date, time: v.time, end_time: v.endTime,
        location: v.location, university: v.university, scope: v.scope, capacity: v.capacity,
        order_needed: v.orderNeeded, team_enabled: v.teamEnabled, team_max_size: v.teamMaxSize,
        target_groups: v.targetGroups, description: v.description, organizer: v.organizer,
        organizer_type: v.organizerType, owner_id: session.id, status, review_note: "",
        reviewed_by: status === "approved" ? session.name : "", reviewed_at: status === "approved" ? now : "",
        cover_url: coverUrl, submitted_at: now, updated_at: now
      });
      if (status === "pending") {
        for (const a of db.users.filter(u => u.role === "admin")) {
          notify(db, a.id, "warning", `Yangi ${v.organizerType.toLowerCase()} arizasi`, `${session.name} “${v.title}” tadbirini tasdiqlashga yubordi.`, "#review");
        }
      }
      saveDb();
      return { ok: true, id, status };
    }

    const evMatch = /^\/api\/events\/([^/]+)(?:\/([^/]+))?$/.exec(pathname);
    if (evMatch) {
      const eventId = decodeURIComponent(evMatch[1]);
      const sub = evMatch[2] || "";
      const ev = db.events.find(e => e.id === eventId);
      if (!ev) throw httpError(404, "Tadbir topilmadi.");

      if (method === "PUT" && !sub) {
        if (!canManageEvent(session, ev)) throw httpError(403, "Faqat tadbir muallifi yoki mas’ul tahrirlay oladi.");
        const v = validateEventPayload(fields, true);
        if (files.cover && files.cover.size > 0) {
          const saved = await saveUploadedFile("covers", files.cover, ["image/jpeg", "image/png", "image/webp"], 5 * 1024 * 1024);
          ev.cover_url = saved.ref;
        }
        const nextStatus = ev.status === "rejected" && session.role !== "admin" ? "pending" : ev.status;
        Object.assign(ev, {
          title: v.title, category: v.category, date: v.date, time: v.time, end_time: v.endTime,
          location: v.location, university: v.university, scope: v.scope, capacity: v.capacity,
          order_needed: v.orderNeeded, team_enabled: v.teamEnabled, team_max_size: v.teamMaxSize,
          target_groups: v.targetGroups, description: v.description, organizer: v.organizer,
          organizer_type: v.organizerType, status: nextStatus, updated_at: new Date().toISOString()
        });
        saveDb();
        return { ok: true, status: nextStatus };
      }

      if (method === "DELETE" && !sub) {
        if (!canManageEvent(session, ev)) throw httpError(403, "Tadbirni o‘chirish huquqingiz yo‘q.");
        db.events = db.events.filter(e => e.id !== ev.id);
        db.registrations = db.registrations.filter(r => r.event_id !== ev.id);
        db.waitlist = db.waitlist.filter(w => w.event_id !== ev.id);
        db.evidence = db.evidence.filter(x => x.event_id !== ev.id);
        db.event_photos = db.event_photos.filter(p => p.event_id !== ev.id);
        db.photo_faces = db.photo_faces.filter(f => f.event_id !== ev.id);
        delete db.orders[ev.id];
        saveDb();
        return { ok: true };
      }

      if (method === "POST" && sub === "photos") {
        if (ev.status !== "approved") throw httpError(400, "Faqat tasdiqlangan tadbirga rasm yuklash mumkin.");
        const saved = await saveUploadedFile("gallery", files.photo, ["image/jpeg", "image/png", "image/webp"], 10 * 1024 * 1024);
        const caption = String(fields.caption || "").trim().slice(0, 300);
        const photoId = uid("photo");
        db.event_photos.push({
          id: photoId, event_id: ev.id, uploader_id: session.id, uploader_name: session.name,
          file_ref: saved.ref, caption, faces_count: 0, created_at: new Date().toISOString()
        });
        const { validFaces, matchedUsers } = indexPhotoFaces(db, photoId, ev, fields.faces, session.id);
        saveDb();
        return { ok: true, photoId, url: resolveMediaUrl(saved.ref), facesCount: validFaces, matchedUsers };
      }

      if (method === "POST" && sub === "bookmark") {
        if (ev.status !== "approved") throw httpError(400, "Faqat tasdiqlangan tadbirlarni saqlash mumkin.");
        const idx = db.saved_events.findIndex(s => s.user_id === session.id && s.event_id === ev.id);
        if (idx !== -1) { db.saved_events.splice(idx, 1); saveDb(); return { ok: true, saved: false }; }
        db.saved_events.push({ user_id: session.id, event_id: ev.id, created_at: new Date().toISOString() });
        saveDb();
        return { ok: true, saved: true };
      }

      if (method === "POST" && sub === "join") {
        if (ev.status !== "approved") throw httpError(400, "Bu tadbirga ro‘yxat ochilmagan.");
        if (eventEnded(ev)) throw httpError(400, "Bu tadbir yakunlangan.");
        if (ev.scope === "internal" && ev.university !== session.university && session.role !== "admin") throw httpError(403, "Bu tadbir faqat mezbon universitet uchun.");
        if (db.registrations.some(r => r.event_id === ev.id && r.user_id === session.id)) throw httpError(409, "Siz allaqachon ro‘yxatdan o‘tgansiz.");
        const needsDoc = Boolean(fields.needsDocument);
        const teamName = ev.team_enabled ? String(fields.teamName || "").trim().slice(0, 60) : "";
        const teamMembers = ev.team_enabled ? String(fields.teamMembers || "").trim().slice(0, 240) : "";
        const regCount = db.registrations.filter(r => r.event_id === ev.id).length;
        if (regCount >= ev.capacity) {
          if (db.waitlist.some(w => w.event_id === ev.id && w.user_id === session.id)) throw httpError(409, "Siz allaqachon kutish ro‘yxatidasiz.");
          db.waitlist.push({ id: uid("wl"), event_id: ev.id, user_id: session.id, needs_document: needsDoc, team_name: teamName, team_members: teamMembers, created_at: new Date().toISOString() });
          const pos = db.waitlist.filter(w => w.event_id === ev.id).length;
          notify(db, session.id, "info", "Kutish ro‘yxatiga qo‘shildingiz", `“${ev.title}” tadbirida ${pos}-navbatdasiz.`, "#registrations");
          saveDb();
          return { ok: true, waitlisted: true, position: pos };
        }
        const code = makeTicketCode();
        const kindLabels = { student: "Talaba", organizer: "Tashkilotchi", tutor: "Tyutor", teacher: "Ustoz", admin: "Mas’ul" };
        db.registrations.push({
          id: uid("r"), event_id: ev.id, user_id: session.id, name: session.name, student_id: session.id,
          group_name: session.group_name, university: session.university, participant_type: kindLabels[session.kind] || "Talaba",
          needs_document: needsDoc, team_name: teamName, team_members: teamMembers, code, verify_code: makeVerifyCode(),
          attended: false, checked_at: null, ai_verified: false, ai_confidence: 0, ai_photo_url: "",
          used_at: null, redeemed_by: null, created_at: new Date().toISOString()
        });
        db.waitlist = db.waitlist.filter(w => !(w.event_id === ev.id && w.user_id === session.id));
        notify(db, session.id, "success", "Ro‘yxatdan o‘tdingiz!", `“${ev.title}” tadbiriga QR chiptangiz tayyor: ${code}`, "#registrations");
        saveDb();
        return { ok: true, waitlisted: false, code };
      }

      if (method === "POST" && sub === "waitlist-leave") {
        db.waitlist = db.waitlist.filter(w => !(w.event_id === ev.id && w.user_id === session.id));
        saveDb();
        return { ok: true };
      }

      if (method === "POST" && sub === "cancel") {
        const idx = db.registrations.findIndex(r => r.event_id === ev.id && r.user_id === session.id);
        if (idx === -1) throw httpError(404, "Ro‘yxatdan o‘tish topilmadi.");
        if (db.registrations[idx].attended) throw httpError(400, "Qatnashuv tasdiqlanganidan so‘ng bekor qilib bo‘lmaydi.");
        db.registrations.splice(idx, 1);
        const promoted = promoteFromWaitlist(db, ev);
        saveDb();
        return { ok: true, promoted: Boolean(promoted) };
      }

      if (method === "POST" && sub === "request-doc") {
        const reg = db.registrations.find(r => r.event_id === ev.id && r.user_id === session.id);
        if (!reg) throw httpError(404, "Avval tadbirga ro‘yxatdan o‘ting.");
        reg.needs_document = true;
        saveDb();
        return { ok: true };
      }

      if (method === "POST" && sub === "decision") {
        if (session.role !== "admin") throw httpError(403, "Faqat mas’ul qaror qabul qila oladi.");
        const decision = fields.decision === "approved" ? "approved" : fields.decision === "rejected" ? "rejected" : "";
        const note = String(fields.note || "").trim().slice(0, 500);
        if (!decision) throw httpError(400, "Qaror turi noto‘g‘ri.");
        if (decision === "rejected" && note.length < 5) throw httpError(400, "Rad etish sababini kamida 5 belgi bilan yozing.");
        const now = new Date().toISOString();
        ev.status = decision; ev.review_note = note; ev.reviewed_by = session.name; ev.reviewed_at = now; ev.updated_at = now;
        if (ev.owner_id) {
          notify(db, ev.owner_id, decision === "approved" ? "success" : "warning",
            decision === "approved" ? "Tadbir arizasi tasdiqlandi!" : "Tadbir arizasi rad etildi",
            decision === "approved" ? `“${ev.title}” tasdiqlandi va umumiy ro‘yxatda e’lon qilindi.` : `“${ev.title}” rad etildi. Sabab: ${note}.`,
            decision === "approved" ? "#manage" : "#registrations");
        }
        saveDb();
        return { ok: true };
      }

      if (method === "GET" && sub === "roster") {
        if (!canManageEvent(session, ev)) throw httpError(403, "Ro‘yxatni faqat tashkilotchi, tyutor (muallif) yoki mas’ul ko‘ra oladi.");
        const registrations = db.registrations.filter(r => r.event_id === ev.id)
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map(r => ({
            id: r.id, name: r.name, studentId: r.student_id, group: r.group_name, university: r.university,
            participantType: r.participant_type, needsDocument: Boolean(r.needs_document),
            teamName: r.team_name, teamMembers: r.team_members, code: r.code, verifyCode: r.verify_code,
            attended: Boolean(r.attended), checkedAt: r.checked_at, aiVerified: Boolean(r.ai_verified), aiConfidence: r.ai_confidence, usedAt: r.used_at
          }));
        const userMap = new Map(db.users.map(u => [u.id, u]));
        const waitlist = db.waitlist.filter(w => w.event_id === ev.id)
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map(w => {
            const u = userMap.get(w.user_id) || {};
            return { id: w.id, created_at: w.created_at, team_name: w.team_name, name: u.name || "", student_id: u.id || w.user_id, group_name: u.group_name || "", university: u.university || "" };
          });
        return { registrations, waitlist };
      }

      if (method === "POST" && (sub === "attendance" || sub === "checkin")) {
        if (!canManageEvent(session, ev)) throw httpError(403, "Qatnashuvni faqat tashkilotchi yoki mas’ul tasdiqlay oladi.");
        let reg;
        if (sub === "checkin" || fields.ticket) {
          const ticket = String(fields.ticket || "").trim().toUpperCase();
          reg = db.registrations.find(r => r.event_id === ev.id && r.code.toUpperCase() === ticket);
          if (!reg) throw httpError(404, "Bu tadbir bo‘yicha bunday chipta kodi topilmadi.");
        } else {
          reg = db.registrations.find(r => r.event_id === ev.id && r.id === String(fields.registrationId || ""));
          if (!reg) throw httpError(404, "Ishtirokchi topilmadi.");
        }
        const present = sub === "checkin" ? true : Boolean(fields.present);
        reg.attended = present;
        reg.checked_at = present ? new Date().toISOString() : null;
        if (present) {
          notify(db, reg.user_id, "success", "Qatnashuvingiz tasdiqlandi! (+20 ball)", `“${ev.title}” tadbiridagi ishtirokingiz tasdiqlandi. Endi tadbir rasmini portfelga joylashingiz mumkin.`, "#portfolio");
        }
        saveDb();
        return { ok: true, participant: { name: reg.name, studentId: reg.student_id, group: reg.group_name, code: reg.code, attended: present } };
      }

      if (sub === "order") {
        if (method === "POST") {
          if (session.role !== "admin") throw httpError(403, "Faqat mas’ul universitet buyrug‘ini biriktira oladi.");
          const number = String(fields.number || "").trim();
          const date = String(fields.date || "").trim();
          if (!number || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw httpError(400, "Buyruq raqami va sanasini to‘g‘ri kiriting.");
          const saved = await saveUploadedFile("orders", files.file, ["application/pdf"], 10 * 1024 * 1024);
          db.orders[ev.id] = {
            event_id: ev.id, number, date, file_ref: saved.ref,
            file_name: saved.originalName || `buyruq-${number}.pdf`, uploaded_by: session.name, uploaded_at: new Date().toISOString()
          };
          for (const r of db.registrations.filter(x => x.event_id === ev.id && x.needs_document)) {
            notify(db, r.user_id, "success", "Universitet buyrug‘i biriktirildi!", `“${ev.title}” uchun № ${number} buyruq yuklandi. Shaxsiy shtrix-kodli NB PDFni oling.`, "#documents");
          }
          saveDb();
          return { ok: true };
        }
        if (method === "GET") {
          if (session.role !== "admin") throw httpError(403, "Asl buyruq PDFni faqat mas’ul yuklab ola oladi.");
          const order = db.orders[ev.id];
          if (!order) throw httpError(404, "Buyruq topilmadi.");
          if (order.file_ref && resolveMediaUrl(order.file_ref)) return dataUrlToBlob(resolveMediaUrl(order.file_ref));
          return generateCertificatePdfBlob({
            studentName: "Universitet buyrug'i (Umumiy ro'yxat)", studentId: `BUYRUQ-${order.number}`,
            studentGroup: "Barcha ishtirokchilar", university: ev.university, eventTitle: ev.title,
            eventDate: ev.date, eventTime: ev.time, eventEndTime: ev.end_time, eventLocation: ev.location,
            orderNumber: order.number, orderDate: order.date, verifyCode: `ORDER-${order.number}-2026`,
            checkedAt: order.uploaded_at, ticketCode: "OFFICIAL-ORDER"
          });
        }
      }

      if (method === "GET" && sub === "certificate") {
        const reg = db.registrations.find(r => r.event_id === ev.id && r.user_id === session.id);
        const order = db.orders[ev.id];
        if (!reg || !reg.attended || !reg.needs_document || !order) {
          throw httpError(400, "Shaxsiy NB PDF faqat tadbirga borganligi tasdiqlangan va universitet buyrug‘i biriktirilgan talabaga beriladi.");
        }
        return generateCertificatePdfBlob({
          studentName: reg.name, studentId: reg.student_id, studentGroup: reg.group_name,
          university: reg.university, eventTitle: ev.title, eventDate: ev.date,
          eventTime: ev.time, eventEndTime: ev.end_time, eventLocation: ev.location,
          orderNumber: order.number, orderDate: order.date, verifyCode: reg.verify_code,
          checkedAt: reg.checked_at, ticketCode: reg.code,
          aiVerified: Boolean(reg.ai_verified), aiConfidence: reg.ai_confidence
        });
      }

      if (method === "POST" && sub === "announcements") {
        if (!canManageEvent(session, ev)) throw httpError(403, "Faqat tashkilotchi yoki mas’ul e’lon yubora oladi.");
        const title = String(fields.title || "").trim(), body = String(fields.body || "").trim();
        if (title.length < 3 || body.length < 5) throw httpError(400, "Sarlavha va matnni to‘liq kiriting.");
        db.announcements.push({ id: uid("ann"), event_id: ev.id, author_id: session.id, author_name: session.name, title: title.slice(0, 120), body: body.slice(0, 1000), created_at: new Date().toISOString() });
        const participants = db.registrations.filter(r => r.event_id === ev.id);
        for (const p of participants) if (p.user_id !== session.id) notify(db, p.user_id, "info", `E’lon: ${ev.title}`, `${title} — ${body.slice(0, 140)}`, "#events");
        saveDb();
        return { ok: true, notified: participants.length };
      }

      if (method === "POST" && sub === "comments") {
        const body = String(fields.body || "").trim();
        if (body.length < 2 || body.length > 600) throw httpError(400, "Savol yoki izoh 2 dan 600 belgigacha bo‘lsin.");
        db.comments.push({ id: uid("c"), event_id: ev.id, user_id: session.id, user_name: session.name, user_role: session.role, body, created_at: new Date().toISOString() });
        if (ev.owner_id && ev.owner_id !== session.id) notify(db, ev.owner_id, "info", `Yangi savol: ${ev.title}`, `${session.name}: ${body.slice(0, 120)}`, "#events");
        saveDb();
        return { ok: true };
      }

      if (method === "POST" && sub === "reviews") {
        const reg = db.registrations.find(r => r.event_id === ev.id && r.user_id === session.id && r.attended);
        if (!reg) throw httpError(403, "Faqat qatnashuvi tasdiqlangan ishtirokchilar baho bera oladi.");
        const rating = Number(fields.rating), comment = String(fields.comment || "").trim().slice(0, 600);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, "Baho 1 dan 5 gacha bo‘lishi kerak.");
        const existing = db.reviews.find(r => r.event_id === ev.id && r.user_id === session.id);
        if (existing) { existing.rating = rating; existing.comment = comment; existing.created_at = new Date().toISOString(); }
        else db.reviews.push({ id: uid("rev"), event_id: ev.id, user_id: session.id, user_name: session.name, rating, comment, created_at: new Date().toISOString() });
        saveDb();
        return { ok: true };
      }

      if (method === "POST" && sub === "report") {
        const reg = db.registrations.find(r => r.event_id === ev.id && r.user_id === session.id && r.attended);
        if (!reg) throw httpError(403, "Avval ushbu tadbirdagi qatnashuvingiz tasdiqlangan bo‘lishi kerak.");
        const note = String(fields.note || "").trim();
        if (note.length < 15 || note.length > 600) throw httpError(400, "Kamida 15 belgili izoh yozing.");
        const saved = await saveUploadedFile("evidence", files.file, ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"], 15 * 1024 * 1024);
        let aiVerified = false, aiConfidence = 0, sharedPhotoId = "", otherMatches = [];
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
                if (conf > aiConfidence) { aiVerified = true; aiConfidence = conf; }
              }
            }
          }
          if (Array.isArray(facesArr) && facesArr.length > 0 && fields.shareToGallery !== "false") {
            sharedPhotoId = uid("photo");
            db.event_photos.push({
              id: sharedPhotoId, event_id: ev.id, uploader_id: session.id, uploader_name: session.name,
              file_ref: saved.ref, caption: note.slice(0, 180), faces_count: 0, created_at: new Date().toISOString()
            });
            const idxRes = indexPhotoFaces(db, sharedPhotoId, ev, facesArr, session.id);
            otherMatches = idxRes.matchedUsers.filter(m => m.userId !== session.id);
            if (aiVerified) {
              for (const pf of db.photo_faces) if (pf.photo_id === sharedPhotoId && pf.matched_user_id === session.id) pf.status = "confirmed";
            }
          }
        }
        if (aiVerified) {
          reg.ai_verified = true; reg.ai_confidence = Math.max(reg.ai_confidence || 0, aiConfidence); reg.ai_photo_url = saved.ref;
        }
        db.evidence.push({
          id: uid("media"), registration_id: reg.id, event_id: ev.id, user_id: session.id, mime_type: saved.mime,
          file_ref: saved.ref, note, ai_verified: aiVerified, ai_confidence: aiConfidence, source_photo_id: sharedPhotoId,
          created_at: new Date().toISOString()
        });
        saveDb();
        return { ok: true, aiVerified, aiConfidence, otherMatchesCount: otherMatches.length };
      }
    }

    const photoDelMatch = /^\/api\/photos\/([^/]+)$/.exec(pathname);
    if (method === "DELETE" && photoDelMatch) {
      const pid = decodeURIComponent(photoDelMatch[1]);
      const ph = db.event_photos.find(p => p.id === pid);
      if (!ph) throw httpError(404, "Rasm topilmadi.");
      if (ph.uploader_id !== session.id && session.role !== "admin") throw httpError(403, "Ruxsat yo‘q.");
      db.event_photos = db.event_photos.filter(p => p.id !== pid);
      db.photo_faces = db.photo_faces.filter(f => f.photo_id !== pid);
      saveDb();
      return { ok: true };
    }

    const eviMatch = /^\/api\/evidence\/([^/]+)$/.exec(pathname);
    if (method === "DELETE" && eviMatch) {
      const id = decodeURIComponent(eviMatch[1]);
      const item = db.evidence.find(e => e.id === id);
      if (!item) throw httpError(404, "Hisobot topilmadi.");
      if (item.user_id !== session.id && session.role !== "admin") throw httpError(403, "Ruxsat yo‘q.");
      db.evidence = db.evidence.filter(e => e.id !== id);
      saveDb();
      return { ok: true };
    }

    if (method === "POST" && pathname === "/api/verify") {
      if (!["admin", "tutor"].includes(session.role)) throw httpError(403, "NB kodini faqat mas’ul yoki tyutor tekshira oladi.");
      const code = String(fields.code || "").trim().toUpperCase();
      const studentId = String(fields.studentId || "").trim().toUpperCase();
      const reg = db.registrations.find(r => r.verify_code.toUpperCase() === code);
      const ev = reg ? db.events.find(e => e.id === reg.event_id) : null;
      const order = reg ? db.orders[reg.event_id] : null;
      if (!reg || !reg.attended || !ev || !order) throw httpError(404, "Bunday tasdiqlangan NB kodi tizimda topilmadi.");
      if (reg.student_id.toUpperCase() !== studentId) {
        throw httpError(403, `DIQQAT! Bu shtrix-kod boshqa talabaga (${reg.student_id}) tegishli — siz kiritgan ${studentId} bilan mos kelmadi!`);
      }
      return {
        name: reg.name, studentId: reg.student_id, group: reg.group_name, university: reg.university,
        title: ev.title, date: ev.date, time: ev.time, endTime: ev.end_time,
        number: order.number, orderDate: order.date,
        aiVerified: Boolean(reg.ai_verified), aiConfidence: reg.ai_confidence,
        usedAt: reg.used_at, redeemedBy: reg.redeemed_by
      };
    }

    if (method === "POST" && pathname === "/api/redeem") {
      if (!["admin", "tutor"].includes(session.role)) throw httpError(403, "Ruxsat yo‘q.");
      const code = String(fields.code || "").trim().toUpperCase();
      const studentId = String(fields.studentId || "").trim().toUpperCase();
      const reg = db.registrations.find(r => r.verify_code.toUpperCase() === code && r.student_id.toUpperCase() === studentId);
      if (!reg || !reg.attended) throw httpError(404, "Hujjat topilmadi.");
      if (reg.used_at) throw httpError(409, "Bu NB hujjati allaqachon 1 marta qabul qilingan — qayta ishlatib bo‘lmaydi!");
      const now = new Date().toISOString();
      reg.used_at = now; reg.redeemed_by = session.name;
      notify(db, reg.user_id, "success", "NB hujjatingiz qabul qilindi", `${session.name} tomonidan ${code} shtrix-kodli NB ko‘chirmasi qabul qilindi.`, "#documents");
      saveDb();
      return { ok: true, usedAt: now };
    }

    throw httpError(404, "API manzili topilmadi.");
  }

  function shouldUseStaticMode() {
    if (typeof window === "undefined") return false;
    try {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get("api")) return false;
      if (localStorage.getItem("renesans_api_base")) return false;
      if (window.RENESANS_API_BASE) return false;
      if (qs.get("mode") === "static") return true;
    } catch {}
    const host = window.location.hostname || "";
    const proto = window.location.protocol || "";
    if (proto === "file:" || host.endsWith(".github.io") || host.endsWith(".pages.dev") || host === "appassets.renesans.local") return true;
    return false;
  }

  return { handle, shouldUseStaticMode };
})();
