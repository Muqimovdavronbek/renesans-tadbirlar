"use strict";

function buildOpenApiSpec(serverUrl = "") {
  return {
    openapi: "3.1.0",
    info: {
      title: "Renesans Tadbirlar REST API",
      version: "2.0.0",
      description:
        "Universitet tadbirlari, QR chiptalar va check-in, aqlli kutish ro'yxati, shaxsiy Code-128 shtrix-kodli NB PDF hujjatlari, 128-D AI yuz tanishli rasmlar galereyasi va yillik ijtimoiy faollik portfeli uchun REST API."
    },
    servers: serverUrl ? [{ url: serverUrl }] : [{ url: "/" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", description: "POST /api/auth/login yoki /api/auth/register dan olingan sessiya tokeni" },
        cookieAuth: { type: "apiKey", in: "cookie", name: "renesans_sid" }
      }
    },
    paths: {
      "/api/health": { get: { tags: ["System"], summary: "Server va SQLite baza holatini tekshirish", responses: { "200": { description: "OK" } } } },
      "/api/openapi.json": { get: { tags: ["System"], summary: "OpenAPI 3.1 spetsifikatsiyasini olish", responses: { "200": { description: "OpenAPI JSON" } } } },
      "/api/state": { get: { tags: ["Bootstrap"], summary: "Joriy foydalanuvchi, tadbirlar, galereya, reyting va analitika holati", responses: { "200": { description: "State payload" } } } },
      "/api/auth/register": { post: { tags: ["Auth"], summary: "Yangi foydalanuvchi hisobini ochish (Talaba + ixtiyoriy Tyutor/Tashkilotchi rol so'rovi)", responses: { "201": { description: "Created + token" } } } },
      "/api/auth/login": { post: { tags: ["Auth"], summary: "Login yoki Universitet ID + parol bilan kirish", responses: { "200": { description: "OK + token" }, "401": { description: "Invalid credentials" } } } },
      "/api/auth/logout": { post: { tags: ["Auth"], summary: "Sessiyani yakunlash", responses: { "200": { description: "OK" } } } },
      "/api/auth/change-password": { post: { tags: ["Auth"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Joriy parolni yangilash", responses: { "200": { description: "OK" } } } },
      "/api/profile": { patch: { tags: ["Profile"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Profil va ko'rinish sozlamalarini yangilash", responses: { "200": { description: "OK" } } } },
      "/api/notifications/read": { post: { tags: ["Notifications"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Bildirishnomalarni o'qilgan deb belgilash", responses: { "200": { description: "OK" } } } },
      "/api/events": { post: { tags: ["Events"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Yangi tadbir / tyutor arizasi yaratish (multipart/form-data yoki JSON)", responses: { "201": { description: "Created" } } } },
      "/api/events/{id}": {
        put: { tags: ["Events"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Tadbirni tahrirlash (muallif yoki Mas'ul)", responses: { "200": { description: "OK" } } },
        delete: { tags: ["Events"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Tadbirni o'chirish (muallif yoki Mas'ul)", responses: { "200": { description: "OK" } } }
      },
      "/api/events/{id}/join": { post: { tags: ["Registrations"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Tadbirga ro'yxatdan o'tish (joy to'lsa avtomatik kutish ro'yxati)", responses: { "201": { description: "Registered" }, "200": { description: "Waitlisted" } } } },
      "/api/events/{id}/cancel": { post: { tags: ["Registrations"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Ishtirokni bekor qilish va 1-navbatdagi kutuvchini avtomatik qabul qilish", responses: { "200": { description: "OK" } } } },
      "/api/events/{id}/waitlist-leave": { post: { tags: ["Registrations"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Kutish ro'yxatidan chiqish", responses: { "200": { description: "OK" } } } },
      "/api/events/{id}/request-doc": { post: { tags: ["NB Documents"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Ro'yxatdan o'tgan tadbir uchun NB hujjati so'rash", responses: { "200": { description: "OK" } } } },
      "/api/events/{id}/bookmark": { post: { tags: ["Events"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Tadbirni saqlanganlarga qo'shish/olib tashlash", responses: { "200": { description: "OK" } } } },
      "/api/events/{id}/ics": { get: { tags: ["Events"], summary: "Tadbirni .ics taqvim fayli sifatida yuklab olish", responses: { "200": { description: "text/calendar" } } } },
      "/api/events/{id}/decision": { post: { tags: ["Admin"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Mas'ul qarori (approved / rejected)", responses: { "200": { description: "OK" } } } },
      "/api/events/{id}/roster": { get: { tags: ["Check-in"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Ishtirokchilar va kutish ro'yxati (Tashkilotchi/Tyutor/Mas'ul)", responses: { "200": { description: "Roster JSON" } } } },
      "/api/events/{id}/checkin": { post: { tags: ["Check-in"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "QR chipta kodi orqali tezkor qatnashuv tasdiqlash", responses: { "200": { description: "Checked in" } } } },
      "/api/events/{id}/attendance": { post: { tags: ["Check-in"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Ishtirokchi qatnashuvini belgilash/bekor qilish", responses: { "200": { description: "OK" } } } },
      "/api/events/{id}/order": {
        post: { tags: ["NB Documents"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Universitet rasmiy NB buyrug'i PDFini yuklash (Mas'ul)", responses: { "200": { description: "OK" } } },
        get: { tags: ["NB Documents"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Asl buyruq PDFini yuklab olish (Mas'ul)", responses: { "200": { description: "application/pdf" } } }
      },
      "/api/events/{id}/certificate": { get: { tags: ["NB Documents"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Shaxsiy Code-128 shtrix-kodli NB PDF ko'chirmasini yuklab olish", responses: { "200": { description: "application/pdf" } } } },
      "/api/events/{id}/announcements": { post: { tags: ["Events"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Ishtirokchilarga ommaviy e'lon yuborish", responses: { "201": { description: "Created" } } } },
      "/api/events/{id}/comments": { post: { tags: ["Events"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Tadbirga savol-javob izohi qoldirish", responses: { "201": { description: "Created" } } } },
      "/api/events/{id}/reviews": { post: { tags: ["Events"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Qatnashgan tadbirni 1-5 yulduz bilan baholash", responses: { "201": { description: "Created" } } } },
      "/api/events/{id}/photos": { post: { tags: ["AI Photos"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Tadbir fotogalereyasiga rasm + 128-D yuz vektorlarini yuklash va avto-qidirish", responses: { "201": { description: "Created + matches" } } } },
      "/api/events/{id}/report": { post: { tags: ["Portfolio"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Portfelga foto/video isbot yuklash (AI yuz tekshiruvi bilan)", responses: { "201": { description: "Created" } } } },
      "/api/face/enroll": {
        post: { tags: ["AI Photos"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "128-D yuz etalonini saqlash va barcha rasmlarni retroaktiv skanerlash", responses: { "200": { description: "OK + matchedCount" } } },
        delete: { tags: ["AI Photos"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Yuz etalonini o'chirish", responses: { "200": { description: "OK" } } }
      },
      "/api/face/rescan": { post: { tags: ["AI Photos"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Barcha tadbir rasmlarini qayta skanerlash", responses: { "200": { description: "OK" } } } },
      "/api/face/matches/{faceId}/confirm": { post: { tags: ["AI Photos"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Topilgan rasmni tasdiqlab portfelga qo'shish", responses: { "200": { description: "Confirmed" } } } },
      "/api/face/matches/{faceId}/reject": { post: { tags: ["AI Photos"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Noto'g'ri topilgan rasmni rad etish", responses: { "200": { description: "Rejected" } } } },
      "/api/portfolio/pdf": { get: { tags: ["Portfolio"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Yillik ijtimoiy faollik portfeli rasmiy PDF hisoboti", responses: { "200": { description: "application/pdf" } } } },
      "/api/attendance-check": { get: { tags: ["Check-in"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Talaba davomati, AI foto isboti va NB holati dosyesi", responses: { "200": { description: "Dossiers JSON" } } } },
      "/api/verify": { post: { tags: ["NB Documents"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "NB shtrix-kod va Talaba IDsi mosligini tekshirish (anti-fraud)", responses: { "200": { description: "Verified" }, "403": { description: "Student ID mismatch" } } } },
      "/api/redeem": { post: { tags: ["NB Documents"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "NB hujjatini bir marta qabul qilish va yopish", responses: { "200": { description: "Redeemed" }, "409": { description: "Already redeemed" } } } },
      "/api/admin/users": {
        get: { tags: ["Admin"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Barcha foydalanuvchilar va rol so'rovlari (Mas'ul)", responses: { "200": { description: "Users JSON" } } },
        post: { tags: ["Admin"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Yangi rasmiy xodim/talaba hisobini yaratish (Mas'ul)", responses: { "201": { description: "Created" } } }
      },
      "/api/admin/users/{id}/role": { patch: { tags: ["Admin"], security: [{ bearerAuth: [] }, { cookieAuth: [] }], summary: "Foydalanuvchi rolini o'zgartirish (Mas'ul)", responses: { "200": { description: "OK" } } } }
    }
  };
}

module.exports = { buildOpenApiSpec };
