"use strict";

/**
 * Pure Node.js PDF 1.4 generator for:
 * 1. Official Renesans NB (Darsdan ozod qilish) Personal Certificate with Code 128B Barcode
 * 2. Annual Social Activity Index (Yillik Ijtimoiy Faollik Portfeli) Official Report PDF
 */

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
    if (i % 2 === 0) {
      ops.push(`${x.toFixed(2)} ${startY.toFixed(2)} ${w.toFixed(2)} ${height.toFixed(2)} re f`);
    }
    x += w;
  }
  return ops.join("\n");
}

function buildSinglePagePdf(streamContent) {
  const streamBytes = Buffer.byteLength(streamContent, "utf8");
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamBytes} >>\nstream\n${streamContent}\nendstream\nendobj\n`
  ];

  let pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, "binary");
}

function generateCertificatePdf({
  studentName,
  studentId,
  studentGroup,
  university,
  eventTitle,
  eventDate,
  eventTime,
  eventEndTime,
  eventLocation,
  orderNumber,
  orderDate,
  verifyCode,
  checkedAt,
  ticketCode,
  aiVerified = false,
  aiConfidence = 0
}) {
  const ops = [];

  ops.push("0.96 0.97 0.99 rg 36 36 523 770 re f");
  ops.push("1 1 1 rg 46 46 503 750 re f");
  ops.push("0.14 0.33 0.83 RG 1.8 w 46 46 503 750 re S");

  ops.push("0.10 0.23 0.58 rg 46 690 503 106 re f");
  ops.push("1 1 1 rg");
  ops.push("BT /F2 18 Tf 72 758 Td (RENESANS TADBIRLAR PLATFORMASI) Tj ET");
  ops.push("0.78 0.87 1 rg");
  ops.push("BT /F1 11 Tf 72 736 Td (SHAXSIY DARSDAN OZOD QILISH (NB) KO'CHIRMASI — BOSHQA SHAXSGA O'TMAYDI) Tj ET");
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
    lines.forEach((line, idx) => {
      ops.push(`BT /F1 11 Tf 205 ${y - idx * 15} Td (${line}) Tj ET`);
    });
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

  return buildSinglePagePdf(ops.join("\n"));
}

function generateAnnualPortfolioPdf({
  studentName,
  studentId,
  studentGroup,
  university,
  year,
  totalPoints,
  level,
  events,
  evidenceCount,
  aiVerifiedPhotos,
  portfolioCode
}) {
  const ops = [];

  ops.push("0.96 0.97 0.99 rg 36 36 523 770 re f");
  ops.push("1 1 1 rg 46 46 503 750 re f");
  ops.push("0.14 0.33 0.83 RG 1.8 w 46 46 503 750 re S");

  ops.push("0.10 0.23 0.58 rg 46 694 503 102 re f");
  ops.push("1 1 1 rg");
  ops.push(`BT /F2 18 Tf 72 760 Td (YILLIK IJTIMOIY FAOLLIK PORTFELI — ${sanitizePdfText(year)}) Tj ET`);
  ops.push("0.78 0.87 1 rg");
  ops.push("BT /F1 11 Tf 72 738 Td (RENESANS TADBIRLAR 2.0  |  TASDIQLANGAN IJTIMOIY FAOLLIK HISOBOTI) Tj ET");
  ops.push(`BT /F1 9.5 Tf 72 716 Td (${sanitizePdfText(university)}) Tj ET`);

  // Student summary box
  ops.push("0.94 0.96 1 rg 72 612 451 64 re f");
  ops.push("0.14 0.33 0.83 RG 0.8 w 72 612 451 64 re S");
  ops.push("0.09 0.14 0.27 rg");
  ops.push(`BT /F2 13 Tf 88 654 Td (${sanitizePdfText(studentName)}   (${sanitizePdfText(studentId)})) Tj ET`);
  ops.push("0.28 0.36 0.50 rg");
  ops.push(`BT /F1 10 Tf 88 636 Td (Guruh: ${sanitizePdfText(studentGroup || "-")}   |   Daraja: ${sanitizePdfText(level)}   |   Jami ball: ${totalPoints} ball) Tj ET`);
  ops.push(`BT /F1 9.5 Tf 88 620 Td (Tasdiqlangan tadbirlar: ${events.length} ta   |   Foto/video isbotlar: ${evidenceCount} ta   |   AI yuz tasdiqlagan: ${aiVerifiedPhotos} ta) Tj ET`);

  // Events table
  let y = 582;
  ops.push("0.10 0.23 0.58 rg");
  ops.push(`BT /F2 11.5 Tf 72 ${y} Td (TASDIQLANGAN TADBIRLAR RO'YXATI (${sanitizePdfText(year)}-YIL)) Tj ET`);
  y -= 22;

  ops.push(`0.93 0.95 0.98 rg 72 ${y - 6} 451 20 re f`);
  ops.push("0.35 0.42 0.55 rg");
  ops.push(`BT /F2 8.5 Tf 80 ${y} Td (#   SANA         TADBIR NOMI                                       ISBOT HOLATI) Tj ET`);
  y -= 22;

  const shown = events.slice(0, 14);
  shown.forEach((ev, idx) => {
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

  // Barcode footer
  const barY = 122;
  ops.push("0.14 0.33 0.83 rg");
  ops.push(`BT /F2 9.5 Tf 72 ${barY + 54} Td (PORTFEL HAQIQIYLIK SHTRIX KODI) Tj ET`);
  ops.push(drawBarcodeOps(portfolioCode, 72, barY, 1.35, 42));
  ops.push("0.09 0.14 0.27 rg");
  ops.push(`BT /F2 10.5 Tf 72 ${barY - 15} Td (${sanitizePdfText(portfolioCode)}   |   Ijtimoiy faollik indeksi: ${totalPoints} ball) Tj ET`);
  ops.push("0.40 0.46 0.58 rg");
  ops.push(`BT /F1 8.5 Tf 72 68 Td (Renesans Tadbirlar 2.0  |  Yillik ijtimoiy faollik rasmiy hisoboti) Tj ET`);

  return buildSinglePagePdf(ops.join("\n"));
}

module.exports = { generateCertificatePdf, generateAnnualPortfolioPdf };
