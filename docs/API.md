# Renesans Tadbirlar — REST API Hujjatlari (v2.0.0)

- **OpenAPI 3.1 spetsifikatsiyasi:** `GET /api/openapi.json`
- **Health check:** `GET /api/health`
- **Autentifikatsiya:** Dual rejim — `HttpOnly` cookie (`renesans_sid` + `X-CSRF-Token`) **yoki** cross-origin/mobil ilovalar uchun `Authorization: Bearer <token>`.
- **CORS:** `ALLOWED_ORIGINS` muhit o‘zgaruvchisi (standart holda `https://muqimovdavronbek.github.io`, `https://appassets.renesans.local`, `http://localhost:*` ruxsat etilgan).

---

## 1. Tizim va Autentifikatsiya

| Metod | Endpoint | Tavsif |
|---|---|---|
| `GET` | `/api/health` | Server va SQLite holati (`200 OK`) |
| `GET` | `/api/openapi.json` | OpenAPI 3.1 JSON hujjati |
| `GET` | `/api/state` | Joriy foydalanuvchi, tadbirlar, rasmlar, reyting va analitika |
| `POST` | `/api/auth/register` | Yangi talaba hisobi (`name, login, password, group, university, requestedRole?`) → `{ ok, userId, token, csrf }` |
| `POST` | `/api/auth/login` | Kirish (`login, password`) → `{ ok, userId, token, csrf }` |
| `POST` | `/api/auth/logout` | Sessiyani yopish |
| `POST` | `/api/auth/change-password` | Parolni yangilash (`currentPassword, newPassword`) |
| `PATCH` | `/api/profile` | Profil va ko‘rinish sozlamalarini saqlash |
| `POST` | `/api/notifications/read` | Bildirishnomalarni o‘qilgan deb belgilash |

### Bearer Token bilan `curl` namunasi
```bash
TOKEN=$(curl -s -X POST http://localhost:3080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"admin","password":"Renesans2026!"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).token)")

curl -s http://localhost:3080/api/admin/users \
  -H "Authorization: Bearer $TOKEN"
```

---

## 2. Tadbirlar, Kutish Ro‘yxati va QR Check-in

| Metod | Endpoint | Tavsif |
|---|---|---|
| `POST` | `/api/events` | Tadbir / Tyutor arizasi yaratish (`JSON` yoki `multipart/form-data` + `cover`) |
| `PUT` | `/api/events/:id` | Tadbirni tahrirlash (muallif yoki Mas’ul) |
| `DELETE` | `/api/events/:id` | Tadbirni o‘chirish (muallif yoki Mas’ul) |
| `POST` | `/api/events/:id/decision` | Mas’ul qarori (`decision: "approved" \| "rejected", note`) |
| `POST` | `/api/events/:id/join` | Ro‘yxatdan o‘tish (`needsDocument, teamName?, teamMembers?`); joy to‘lsa avtomatik Waitlist |
| `POST` | `/api/events/:id/cancel` | Bekor qilish + 1-navbatdagi kutuvchini avtomatik qabul qilish |
| `POST` | `/api/events/:id/waitlist-leave` | Kutish ro‘yxatidan chiqish |
| `POST` | `/api/events/:id/bookmark` | Saqlanganlarga qo‘shish / olish |
| `GET` | `/api/events/:id/ics` | `.ics` taqvim faylini yuklab olish |
| `GET` | `/api/events/:id/roster` | Ishtirokchilar va kutish ro‘yxati (Tashkilotchi/Tyutor/Mas’ul) |
| `POST` | `/api/events/:id/checkin` | QR chipta kodi bilan tezkor tasdiqlash (`{ ticket }`) |
| `POST` | `/api/events/:id/attendance` | Davomatni belgilash/bekor qilish (`{ registrationId, present }`) |
| `POST` | `/api/events/:id/announcements` | Ishtirokchilarga ommaviy e’lon yuborish |
| `POST` | `/api/events/:id/comments` | Savol-javob izohi |
| `POST` | `/api/events/:id/reviews` | Qatnashgan tadbirga 1–5 yulduz baho va sharh |

---

## 3. NB Hujjatlar, Davomat Nazorati va Portfel PDF

| Metod | Endpoint | Tavsif |
|---|---|---|
| `POST` | `/api/events/:id/request-doc` | NB hujjati so‘rash |
| `POST` | `/api/events/:id/order` | Rasmiy buyruq PDF yuklash (`multipart/form-data`: `number, date, file`) — Mas’ul |
| `GET` | `/api/events/:id/order` | Asl buyruq PDFni yuklab olish — Mas’ul |
| `GET` | `/api/events/:id/certificate` | Shaxsiy Code-128 shtrix-kodli NB PDF ko‘chirmasi |
| `POST` | `/api/verify` | Shtrix-kod + Talaba IDsi anti-fraud tekshiruvi (`{ code, studentId }`) |
| `POST` | `/api/redeem` | NB hujjatini 1 marta qabul qilish va yopish (`{ code, studentId }`) |
| `GET` | `/api/attendance-check?q=...` | Talaba tadbirga borgan-bormaganini tekshirish dosyesi (Tyutor/Tashkilotchi/Mas’ul) |
| `POST` | `/api/events/:id/report` | Portfelga foto/video isbot yuklash (AI yuz tekshiruvi bilan) |
| `DELETE` | `/api/evidence/:id` | Portfel hisobotini o‘chirish |
| `GET` | `/api/portfolio/pdf?year=2026` | Yillik ijtimoiy faollik rasmiy PDF hisoboti |

---

## 4. AI Yuz Tanish & Rasmlar Galereyasi

| Metod | Endpoint | Tavsif |
|---|---|---|
| `POST` | `/api/face/enroll` | 128-D yuz etaloni (`photo` + `descriptor`) + barcha rasmlarni retroaktiv skanerlash |
| `POST` | `/api/face/rescan` | Galereyani qayta skanerlash |
| `DELETE` | `/api/face/enroll` | Yuz etalonini o‘chirish |
| `POST` | `/api/events/:id/photos` | Tadbir rasmi (`photo, caption?, faces`) yuklash + barcha talabalar bilan AI solishtirish |
| `DELETE` | `/api/photos/:id` | Galereyadan rasmni o‘chirish |
| `POST` | `/api/face/matches/:faceId/confirm` | «Siz tushgan rasm» ni tasdiqlab portfelga qo‘shish |
| `POST` | `/api/face/matches/:faceId/reject` | Noto‘g‘ri moslikni rad etish |

---

## 5. Admin — Foydalanuvchilar va Rollar (RBAC)

| Metod | Endpoint | Tavsif |
|---|---|---|
| `GET` | `/api/admin/users?q=...` | Foydalanuvchilar va rol so‘rovlari ro‘yxati |
| `POST` | `/api/admin/users` | Yangi rasmiy Tyutor/Tashkilotchi/Talaba/Mas’ul hisobini yaratish |
| `PATCH` | `/api/admin/users/:id/role` | Foydalanuvchi rolini o‘zgartirish (`student \| organizer \| tutor \| admin`) |
